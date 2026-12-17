# Provision GitHub Actions secrets + optional Render/Vercel via API keys in .env
# Add to .env (never commit): RENDER_API_KEY=, VERCEL_TOKEN=, VERCEL_ORG_ID=, VERCEL_PROJECT_ID=
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root

function Read-DotEnv($path) {
  if (-not (Test-Path $path)) { return @{} }
  $vars = @{}
  Get-Content $path | ForEach-Object {
    if ($_ -match '^\s*#' -or $_ -notmatch '=') { return }
    $k, $v = $_ -split '=', 2
    $vars[$k.Trim()] = $v.Trim()
  }
  $vars
}

$vars = Read-DotEnv (Join-Path $Root ".env")
$front = Read-DotEnv (Join-Path $Root "frontend\.env.local")

$gh = "${env:ProgramFiles}\GitHub CLI\gh.exe"
if (-not (Test-Path $gh)) { $gh = "gh" }
$repo = "wahidpanda/probashisathi"

$ref = "dpcmvzgsezismttpobgm"
if ($vars["DATABASE_URL"] -match 'postgres\.([a-z0-9]+)') { $ref = $Matches[1] }
# GitHub Actions: prefer Session pooler :5432 (IPv4-friendly); direct db.* often fails on IPv6 from Actions
$dbDirect = $vars["DATABASE_URL"] -replace ':6543', ':5432'

$secret = $vars["SECRET_KEY"]
if ($secret -match 'change-me') {
  $secret = (python -c "import secrets; print(secrets.token_hex(32))").Trim()
}
$fernet = $vars["ENCRYPTION_KEY"]
if ($fernet -match 'change-me') {
  $fernet = (python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())").Trim()
}

function Set-GhSecret($name, $value) {
  if (-not $value) { return }
  $value | & $gh secret set $name --repo $repo | Out-Null
  Write-Host "GitHub secret set: $name" -ForegroundColor DarkGreen
}

Set-GhSecret "DATABASE_URL" $dbDirect
if ($vars["RENDER_API_KEY"]) { Set-GhSecret "RENDER_API_KEY" $vars["RENDER_API_KEY"] }
if ($vars["VERCEL_TOKEN"]) { Set-GhSecret "VERCEL_TOKEN" $vars["VERCEL_TOKEN"] }
if ($vars["VERCEL_ORG_ID"]) { Set-GhSecret "VERCEL_ORG_ID" $vars["VERCEL_ORG_ID"] }
if ($vars["VERCEL_PROJECT_ID"]) { Set-GhSecret "VERCEL_PROJECT_ID" $vars["VERCEL_PROJECT_ID"] }

# --- Render API (optional) ---
if ($vars["RENDER_API_KEY"]) {
  $headers = @{ Authorization = "Bearer $($vars['RENDER_API_KEY'])"; Accept = "application/json"; "Content-Type" = "application/json" }
  $ownerRes = Invoke-RestMethod -Uri "https://api.render.com/v1/owners" -Headers $headers
  $ownerId = $ownerRes[0].owner.id
  Write-Host "Render owner: $($ownerRes[0].owner.name)" -ForegroundColor Cyan

  $body = @{
    type    = "web_service"
    name    = "probashisathi-api"
    ownerId = $ownerId
    repo    = "https://github.com/wahidpanda/probashisathi"
    branch  = "main"
    rootDir = ""
    serviceDetails = @{
      runtime       = "docker"
      plan          = "free"
      region        = "singapore"
      envSpecificDetails = @{
        dockerfilePath = "./backend/Dockerfile"
        dockerContext    = "./backend"
      }
      envVars = @(
        @{ key = "APP_ENV"; value = "production" }
        @{ key = "DATABASE_URL"; value = $vars["DATABASE_URL"] }
        @{ key = "SECRET_KEY"; value = $secret }
        @{ key = "ENCRYPTION_KEY"; value = $fernet }
        @{ key = "OPENROUTER_API_KEY"; value = $vars["OPENROUTER_API_KEY"] }
        @{ key = "LLM_PROVIDER"; value = "auto" }
        @{ key = "TELEGRAM_BOT_TOKEN"; value = $vars["TELEGRAM_BOT_TOKEN"] }
        @{ key = "TELEGRAM_WEBHOOK_SECRET"; value = $vars["TELEGRAM_WEBHOOK_SECRET"] }
      )
      healthCheckPath = "/health"
    }
    autoDeploy = "yes"
  } | ConvertTo-Json -Depth 8

  try {
    $svc = Invoke-RestMethod -Method POST -Uri "https://api.render.com/v1/services" -Headers $headers -Body $body
    $apiUrl = "https://$($svc.serviceDetails.url)"
    Write-Host "Render API deployed: $apiUrl" -ForegroundColor Green
    # Patch FRONTEND_URL after Vercel
    $env:RENDER_SERVICE_URL = $apiUrl
  } catch {
    Write-Warning "Render create failed (service may already exist): $($_.Exception.Message)"
    $list = Invoke-RestMethod -Uri "https://api.render.com/v1/services?limit=20" -Headers $headers
    $match = $list | ForEach-Object { $_.service } | Where-Object { $_.name -eq "probashisathi-api" } | Select-Object -First 1
    if ($match) {
      $env:RENDER_SERVICE_URL = "https://$($match.serviceDetails.url)"
      Write-Host "Existing Render service: $env:RENDER_SERVICE_URL" -ForegroundColor Cyan
    }
  }
} else {
  Write-Host "Skip Render API (set RENDER_API_KEY in .env). Use:" -ForegroundColor Yellow
  Write-Host "  https://render.com/deploy?repo=https://github.com/wahidpanda/probashisathi" -ForegroundColor Yellow
}

# --- Vercel CLI (optional) ---
if ($vars["VERCEL_TOKEN"] -and $env:RENDER_SERVICE_URL) {
  Set-Location (Join-Path $Root "frontend")
  $env:VERCEL_TOKEN = $vars["VERCEL_TOKEN"]
  npx --yes vercel@latest deploy --prod --yes --token $env:VERCEL_TOKEN `
    -e "NEXT_PUBLIC_API_URL=$($env:RENDER_SERVICE_URL)" `
    -e "NEXT_PUBLIC_SUPABASE_URL=$($vars['SUPABASE_URL'])" `
    -e "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$($front['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'])" 2>&1 | Out-Host
} else {
  Write-Host "Vercel: sign in at https://vercel.com/new/import?s=https://github.com/wahidpanda/probashisathi&rootDirectory=frontend" -ForegroundColor Yellow
  if ($env:RENDER_SERVICE_URL) {
    Write-Host "  NEXT_PUBLIC_API_URL=$($env:RENDER_SERVICE_URL)" -ForegroundColor Gray
  }
}

Write-Host "`nDone. Update Render FRONTEND_URL to your Vercel URL after web deploy." -ForegroundColor Green