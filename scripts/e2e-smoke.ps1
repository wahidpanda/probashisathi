# End-to-end smoke test (local API + optional public tunnel)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$envFile = Join-Path $Root ".env"
$vars = @{}
Get-Content $envFile | ForEach-Object {
  if ($_ -match '^\s*([^#=]+)=(.*)$') { $vars[$Matches[1].Trim()] = $Matches[2].Trim() }
}
$api = if ($env:API_PORT) { "http://127.0.0.1:$($env:API_PORT)" } else { "http://127.0.0.1:8001" }
$secret = $vars["TELEGRAM_WEBHOOK_SECRET"]
$token = $vars["TELEGRAM_BOT_TOKEN"]
$public = $vars["API_PUBLIC_URL"]
$email = "e2e-smoke-$(Get-Random)@example.com"
$tgUser = 880000 + (Get-Random -Maximum 99999)

$fail = 0
function Ok($name) { Write-Host "[OK] $name" -ForegroundColor Green }
function Bad($name, $detail) {
  Write-Host "[FAIL] $name — $detail" -ForegroundColor Red
  $script:fail++
}

Write-Host "`n=== ProbashiSathi E2E smoke ===`n" -ForegroundColor Cyan

try {
  $h = Invoke-RestMethod "$api/health" -TimeoutSec 10
  if ($h.status -eq "healthy") { Ok "API health" } else { Bad "API health" $h }
} catch { Bad "API health" $_.Exception.Message }

try {
  $m = Invoke-RestMethod "https://api.telegram.org/bot$token/getWebhookInfo" -TimeoutSec 15
  $u = $m.result.url
  if ($u -and $u -eq "$public/bots/telegram") { Ok "Telegram webhook URL" } else { Bad "Telegram webhook URL" "got '$u' want '$public/bots/telegram'" }
  if ($m.result.last_error_message) { Bad "Telegram last_error" $m.result.last_error_message } else { Ok "Telegram no webhook error" }
} catch { Bad "getWebhookInfo" $_.Exception.Message }

try {
  $ml = Invoke-RestMethod "$api/auth/magic-link" -Method Post -ContentType "application/json" -Body (@{ email = $email } | ConvertTo-Json)
  $code = $ml.login_code
  $code = [string]$code
  if ($code.Length -eq 6) { Ok "auth/magic-link + OTP" } else { Bad "magic-link" "no 6-digit code ($code)" }
  $v = Invoke-RestMethod "$api/auth/verify" -Method Post -ContentType "application/json" -Body (@{ email = $email; code = $code } | ConvertTo-Json)
  if ($v.access_token -and $v.public_uid -match '^PS-') { Ok "auth/verify + public_uid $($v.public_uid)" } else { Bad "verify" "no token/uid" }
  $jwt = $v.access_token
  $uid = $v.public_uid
  $me = Invoke-RestMethod "$api/auth/me" -Headers @{ Authorization = "Bearer $jwt" }
  if ($me.public_uid -eq $uid) { Ok "auth/me" } else { Bad "auth/me" "uid mismatch" }
  $lc = Invoke-RestMethod "$api/auth/telegram/link-code" -Method Post -Headers @{ Authorization = "Bearer $jwt" } -ContentType "application/json" -Body "{}"
  if ($lc.code) { Ok "telegram/link-code -> $($lc.code)" } else { Bad "link-code" "empty" }

  $headers = @{ "X-Telegram-Bot-Api-Secret-Token" = $secret; "Content-Type" = "application/json" }
  $startBody = @{ update_id = 1; message = @{ message_id = 1; from = @{ id = $tgUser; first_name = "E2E" }; chat = @{ id = $tgUser; type = "private" }; text = "/start" } } | ConvertTo-Json -Depth 6 -Compress
  $r1 = Invoke-RestMethod "$api/bots/telegram" -Method Post -Headers $headers -Body $startBody
  if ($r1.ok) { Ok "webhook /start local" } else { Bad "webhook /start" ($r1 | ConvertTo-Json) }

  $loginBody = @{ update_id = 2; message = @{ message_id = 2; from = @{ id = $tgUser; first_name = "E2E" }; chat = @{ id = $tgUser; type = "private" }; text = "/login $email" } } | ConvertTo-Json -Depth 6 -Compress
  Invoke-RestMethod "$api/bots/telegram" -Method Post -Headers $headers -Body $loginBody | Out-Null
  Ok "webhook /login email"

  $uidBody = @{ update_id = 3; message = @{ message_id = 3; from = @{ id = $tgUser; first_name = "E2E" }; chat = @{ id = $tgUser; type = "private" }; text = $uid } } | ConvertTo-Json -Depth 6 -Compress
  Invoke-RestMethod "$api/bots/telegram" -Method Post -Headers $headers -Body $uidBody | Out-Null
  Ok "webhook UID submit"

  $linkBody = @{ update_id = 4; message = @{ message_id = 4; from = @{ id = ($tgUser + 1); first_name = "Alt" }; chat = @{ id = ($tgUser + 1); type = "private" }; text = "/link $($lc.code)" } } | ConvertTo-Json -Depth 6 -Compress
  Invoke-RestMethod "$api/bots/telegram" -Method Post -Headers $headers -Body $linkBody | Out-Null
  Ok "webhook /link code"

  $chatBody = @{ text = "agency fee 5 lakh taka thik ache?"; session = $null } | ConvertTo-Json
  $ch = Invoke-RestMethod "$api/chat" -Method Post -Headers @{ Authorization = "Bearer $jwt"; "Content-Type" = "application/json" } -Body $chatBody
  if ($ch.response_bn) { Ok "POST /chat (len $($ch.response_bn.Length))" } else { Bad "/chat" "empty response" }
} catch {
  Bad "auth/chat flow" $_.Exception.Message
}

if ($public) {
  try {
    $ip = (curl.exe -s "https://1.1.1.1/dns-query?name=$([uri]::new($public).Host)&type=A" -H "accept: application/dns-json" | ConvertFrom-Json).Answer[0].data
    $json = '{"update_id":5,"message":{"message_id":5,"from":{"id":1,"first_name":"T"},"chat":{"id":1,"type":"private"},"text":"/start"}}'
    $f = Join-Path $Root "tools\e2e-tg.json"
    [IO.File]::WriteAllText($f, $json)
    $out = curl.exe -s -w "`nHTTP:%{http_code}" --resolve "$([uri]::new($public).Host):443:${ip}" -X POST "$public/bots/telegram" -H "Content-Type: application/json" -H "X-Telegram-Bot-Api-Secret-Token: $secret" --data-binary "@$f"
    if ($out -match 'HTTP:200' -and $out -match '"ok":true') { Ok "public tunnel POST /bots/telegram" } else { Bad "public tunnel" $out }
  } catch { Bad "public tunnel" $_.Exception.Message }
}

Write-Host "`n=== Result: $($fail) failure(s) ===`n" -ForegroundColor $(if ($fail -eq 0) { "Green" } else { "Red" })
exit $fail