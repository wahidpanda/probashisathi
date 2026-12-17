# Creates a new public GitHub repo and pushes main (no secrets — .gitignore enforced).
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  Write-Error "Install GitHub CLI: winget install GitHub.cli"
}
$loggedIn = $false
try {
  gh auth status *> $null
  if ($LASTEXITCODE -eq 0) { $loggedIn = $true }
} catch { }
if (-not $loggedIn) {
  Write-Host "Log in to GitHub (browser opens):" -ForegroundColor Yellow
  gh auth login -h github.com -p https -w
}

$name = if ($env:GITHUB_REPO_NAME) { $env:GITHUB_REPO_NAME } else { "probashisathi" }
if (git remote get-url origin 2>$null) {
  Write-Host "Remote origin already set. Pushing..." -ForegroundColor Cyan
  git push -u origin main
  exit 0
}

Write-Host "Creating public repo: $name" -ForegroundColor Cyan
gh repo create $name --public --source=. --remote=origin --push --description "Bangla-first migrant worker protection agent (ProbashiSathi)"
Write-Host "Done. Set GitHub secret DATABASE_URL for nightly backups (see DEPLOY.md)." -ForegroundColor Green