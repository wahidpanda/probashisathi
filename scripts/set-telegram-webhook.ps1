# Register Telegram webhook (needs HTTPS public URL → your API)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$envFile = Join-Path $Root ".env"
if (-not (Test-Path $envFile)) { Write-Error "Missing $envFile — copy from .env.example"; exit 1 }

$vars = @{}
Get-Content $envFile | ForEach-Object {
  if ($_ -match '^\s*([^#=]+)=(.*)$') { $vars[$Matches[1].Trim()] = $Matches[2].Trim() }
}
$token = $vars["TELEGRAM_BOT_TOKEN"]
$secret = $vars["TELEGRAM_WEBHOOK_SECRET"]
$base = $vars["API_PUBLIC_URL"]
if (-not $token) { Write-Error "Set TELEGRAM_BOT_TOKEN in .env (from @BotFather)"; exit 1 }
if (-not $base) { Write-Error "Set API_PUBLIC_URL=https://your-tunnel.example (localtunnel/ngrok/named Cloudflare)"; exit 1 }
$base = $base.TrimEnd('/')
if ($base -match '\.trycloudflare\.com$') {
  Write-Host @"

WARNING: Telegram often rejects quick *.trycloudflare.com URLs (Failed to resolve host).
Use localtunnel:  .\scripts\start-localtunnel.ps1  → set API_PUBLIC_URL=https://....loca.lt
Or Cloudflare named tunnel + your own domain.
"@ -ForegroundColor Yellow
}
$webhookUrl = "$base/bots/telegram"

$bodyObj = @{ url = $webhookUrl; drop_pending_updates = $true }
if ($secret -and $secret -ne "change-me-random-string") {
  $bodyObj.secret_token = $secret
}
$body = $bodyObj | ConvertTo-Json

Write-Host "Webhook URL: $webhookUrl"
$r = Invoke-RestMethod -Uri "https://api.telegram.org/bot$token/setWebhook" -Method Post -ContentType "application/json" -Body $body
$r | ConvertTo-Json
if ($r.ok) { Write-Host "`nDone. Message your bot on Telegram." -ForegroundColor Green }