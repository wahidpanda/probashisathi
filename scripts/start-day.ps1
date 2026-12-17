# Morning stack: API + Next.js + Cloudflare quick tunnel, updates .env URLs
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$tools = Join-Path $Root "tools"
$envFile = Join-Path $Root ".env"
$cf = "${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe"
if (-not (Test-Path $cf)) { Write-Error "Install: winget install Cloudflare.cloudflared"; exit 1 }

Stop-Process -Name cloudflared -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $tools | Out-Null

$backend = Join-Path $Root "backend"
$apiPort = if ($env:API_PORT) { $env:API_PORT } else { "8001" }
$env:PYTHONPATH = $backend
Get-NetTCPConnection -LocalPort $apiPort -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
  Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}
Start-Process -FilePath "py" -ArgumentList "-3.11","-m","uvicorn","app.main:app","--host","127.0.0.1","--port",$apiPort `
  -WorkingDirectory $backend -WindowStyle Minimized
Start-Process -FilePath "npm" -ArgumentList "run","dev" `
  -WorkingDirectory (Join-Path $Root "frontend") -WindowStyle Minimized

Write-Host "Waiting for API..." -ForegroundColor Cyan
for ($i = 0; $i -lt 30; $i++) {
  try {
    $h = Invoke-RestMethod "http://127.0.0.1:$apiPort/health" -TimeoutSec 2
    if ($h.status -eq "healthy") { break }
  } catch { Start-Sleep -Seconds 1 }
}

$log = Join-Path $tools "cloudflared-tunnel.log"
Remove-Item $log -ErrorAction SilentlyContinue
Start-Process -FilePath $cf -ArgumentList @("tunnel", "--url", "http://127.0.0.1:$apiPort", "--logfile", $log, "--loglevel", "info") -WindowStyle Hidden

$url = $null
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 2
  if (-not (Test-Path $log)) { continue }
  $m = [regex]::Match((Get-Content $log -Raw), 'https://[a-z0-9-]+\.trycloudflare\.com')
  if ($m.Success) { $url = $m.Value; break }
}
if (-not $url) { Write-Error "Tunnel URL not found in $log"; exit 1 }

$content = Get-Content $envFile -Raw
$content = $content -replace '(?m)^API_PUBLIC_URL=.*$', "API_PUBLIC_URL=$url"
$content = $content -replace '(?m)^CLOUDFLARE_TUNNEL_URL=.*$', "CLOUDFLARE_TUNNEL_URL=$url"
if ($content -notmatch '(?m)^CLOUDFLARE_TUNNEL_URL=') { $content += "`nCLOUDFLARE_TUNNEL_URL=$url`n" }
Set-Content -Path $envFile -Value $content.TrimEnd() -NoNewline

Write-Host @"

Ready:
  Web (local)     http://localhost:3000
  API (local)     http://127.0.0.1:$apiPort/health
  API (Cloudflare) $url

Telegram webhook: run .\scripts\set-telegram-webhook.ps1
  (quick *.trycloudflare.com often fails Telegram DNS — see docs/TELEGRAM_BN.md)
"@ -ForegroundColor Green