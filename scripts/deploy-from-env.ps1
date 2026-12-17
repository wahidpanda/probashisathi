# Reads repo-root .env (never committed) and configures GitHub + prints Render/Vercel steps.
# Requires: gh (GitHub CLI). Optional: VERCEL_TOKEN, RENDER_API_KEY for full automation.
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
$envFile = Join-Path $Root ".env"
if (-not (Test-Path $envFile)) { Write-Error "Missing .env at $envFile" }

function Read-DotEnv($path) {
  $vars = @{}
  Get-Content $path | ForEach-Object {
    if ($_ -match '^\s*#' -or $_ -notmatch '=') { return }
    $k, $v = $_ -split '=', 2
    $vars[$k.Trim()] = $v.Trim()
  }
  $vars
}

$vars = Read-DotEnv $envFile
$ref = "dpcmvzgsezismttpobgm"
if ($vars["DATABASE_URL"] -match 'postgres\.([a-z0-9]+)')) { $ref = $Matches[1] }
# Supabase direct URL for pg_dump (GitHub Actions backup)
$dbBackup = $vars["DATABASE_URL"] -replace '@aws-1[^@]+:6543', "@db.${ref}.supabase.co:5432" -replace 'postgres\.([a-z0-9]+):', 'postgres:'

$gh = "${env:ProgramFiles}\GitHub CLI\gh.exe"
if (-not (Test-Path $gh)) { $gh = "gh" }

& $gh secret set DATABASE_URL --repo wahidpanda/probashisathi --body $dbBackup | Out-Null
Write-Host "GitHub secret DATABASE_URL updated (direct :5432 for backups)." -ForegroundColor Green

# Production keys (generate if placeholders)
$secret = $vars["SECRET_KEY"]
if ($secret -match 'change-me') {
  $secret = python -c "import secrets; print(secrets.token_hex(32))"
}
$fernet = $vars["ENCRYPTION_KEY"]
if ($fernet -match 'change-me') {
  $fernet = python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
}

$renderEnv = @{
  APP_ENV            = "production"
  DATABASE_URL       = $vars["DATABASE_URL"]
  FRONTEND_URL       = $env:VERCEL_PRODUCTION_URL  # set after Vercel deploy
  API_PUBLIC_URL     = $env:RENDER_SERVICE_URL
  SECRET_KEY         = $secret
  ENCRYPTION_KEY     = $fernet
  OPENROUTER_API_KEY = $vars["OPENROUTER_API_KEY"]
  LLM_PROVIDER       = "auto"
  TELEGRAM_BOT_TOKEN = $vars["TELEGRAM_BOT_TOKEN"]
  TELEGRAM_WEBHOOK_SECRET = $vars["TELEGRAM_WEBHOOK_SECRET"]
}

Write-Host "`n--- Render (Dashboard -> probashisathi-api -> Environment) ---" -ForegroundColor Cyan
$renderEnv.GetEnumerator() | Sort-Object Name | ForEach-Object {
  if ($_.Value) { Write-Host "$($_.Key)=<set in dashboard>" }
}

$vercelEnv = @{
  NEXT_PUBLIC_API_URL                = $env:RENDER_SERVICE_URL
  NEXT_PUBLIC_SUPABASE_URL           = $vars["SUPABASE_URL"]
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = (Read-DotEnv (Join-Path $Root "frontend\.env.local"))["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]
}
Write-Host "`n--- Vercel (Project -> Settings -> Environment Variables) ---" -ForegroundColor Cyan
$vercelEnv.GetEnumerator() | ForEach-Object {
  if ($_.Value) { Write-Host "$($_.Key)=<set in dashboard>" }
}

Write-Host "`nBlueprint URL: https://render.com/deploy?repo=https://github.com/wahidpanda/probashisathi" -ForegroundColor Yellow
Write-Host "Vercel import: https://vercel.com/new (root: frontend)" -ForegroundColor Yellow