# Local stack for manual E2E (Windows PowerShell)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

$docker = "C:\Program Files\Docker\Docker\resources\bin\docker.exe"
if (-not (Test-Path $docker)) {
    Write-Host @"
Docker Desktop not found. Install it first:
  https://www.docker.com/products/docker-desktop/
Then re-run:  .\scripts\start-local.ps1
"@ -ForegroundColor Yellow
    exit 1
}

& $docker compose up -d postgres redis minio
Write-Host "Waiting for Postgres..." -ForegroundColor Cyan
Start-Sleep -Seconds 8

$backend = Join-Path $Root "backend"
$env:PYTHONPATH = $backend
Start-Process -WorkingDirectory $backend -FilePath "py" -ArgumentList "-3.11","-m","uvicorn","app.main:app","--reload","--host","0.0.0.0","--port","8000"
Start-Process -WorkingDirectory (Join-Path $Root "frontend") -FilePath "npm" -ArgumentList "run","dev"

Write-Host @"

Stack starting:
  Web   -> http://localhost:3000
  API   -> http://localhost:8000/health
  MinIO -> http://localhost:9001  (minioadmin / minioadmin)

E2E: open Web -> Login -> magic link -> Chat -> send a Bangla message.
"@ -ForegroundColor Green