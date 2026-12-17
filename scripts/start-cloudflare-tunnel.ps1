# Quick Cloudflare tunnel → local API (for Telegram webhook / remote testing)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$tools = Join-Path $Root "tools"
New-Item -ItemType Directory -Force -Path $tools | Out-Null

$cf = @(
  "${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe",
  (Join-Path $tools "cloudflared.exe"),
  "cloudflared"
) | Where-Object { $_ -eq "cloudflared" -or (Test-Path $_) } | Select-Object -First 1

if (-not $cf) {
  Write-Host "Install cloudflared: winget install Cloudflare.cloudflared" -ForegroundColor Yellow
  exit 1
}

$apiPort = if ($env:API_PORT) { $env:API_PORT } else { "8000" }
$log = Join-Path $tools "cloudflared-tunnel.log"

Write-Host "Starting tunnel → http://127.0.0.1:$apiPort" -ForegroundColor Cyan
Write-Host "Log: $log" -ForegroundColor DarkGray
Write-Host "After URL appears, set API_PUBLIC_URL in .env and run .\scripts\set-telegram-webhook.ps1`n" -ForegroundColor Yellow

if ($cf -eq "cloudflared") {
  & cloudflared tunnel --url "http://127.0.0.1:$apiPort" --logfile $log --loglevel info
} else {
  & $cf tunnel --url "http://127.0.0.1:$apiPort" --logfile $log --loglevel info
}