# Public HTTPS URL for Telegram webhook (free; URL changes each run)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$apiPort = if ($env:API_PORT) { $env:API_PORT } else { "8001" }
Write-Host "Starting localtunnel → port $apiPort (keep this window open)" -ForegroundColor Cyan
Write-Host "When the URL appears, webhook will auto-register if -AutoRegister is set.`n" -ForegroundColor Yellow

if ($AutoRegister) {
  $job = Start-Job { param($p) npx -y localtunnel --port $p 2>&1 } -ArgumentList $apiPort
  $url = $null
  for ($i = 0; $i -lt 45; $i++) {
    Start-Sleep -Seconds 2
    $lines = Receive-Job $job -ErrorAction SilentlyContinue
    foreach ($line in @($lines)) {
      if ($line -match '(https://[a-z0-9-]+\.loca\.lt)') { $url = $Matches[1]; break }
    }
    if ($url) { break }
  }
  if (-not $url) {
    Write-Error "Could not read localtunnel URL from output"
    exit 1
  }
  Write-Host "Tunnel URL: $url" -ForegroundColor Green
  $envFile = Join-Path $Root ".env"
  $c = Get-Content $envFile -Raw
  $c = $c -replace '(?m)^API_PUBLIC_URL=.*$', "API_PUBLIC_URL=$url"
  Set-Content -Path $envFile -Value $c.TrimEnd() -NoNewline
  & (Join-Path $Root "scripts\set-telegram-webhook.ps1")
  Write-Host "`nForwarding — do not close. Ctrl+C to stop.`n" -ForegroundColor Cyan
  Receive-Job $job -Wait
  exit 0
}

Write-Host "Tip: .\scripts\start-localtunnel.ps1 -AutoRegister  → updates .env + Telegram webhook`n" -ForegroundColor DarkGray
npx -y localtunnel --port $apiPort