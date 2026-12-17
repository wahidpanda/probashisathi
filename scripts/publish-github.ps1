# Creates a new public GitHub repo and pushes main (no secrets — .gitignore enforced).
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root

function Resolve-Gh {
  $cmd = Get-Command gh -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $default = "${env:ProgramFiles}\GitHub CLI\gh.exe"
  if (Test-Path $default) { return $default }
  $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" +
    [System.Environment]::GetEnvironmentVariable("Path", "User")
  $cmd = Get-Command gh -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  Write-Error "GitHub CLI not found. Run: winget install GitHub.cli`nThen close and reopen PowerShell, or run this script again."
}

$gh = Resolve-Gh

$loggedIn = $false
& $gh auth status 2>$null | Out-Null
if ($LASTEXITCODE -eq 0) { $loggedIn = $true }
if (-not $loggedIn) {
  Write-Host "Log in to GitHub (browser / device code):" -ForegroundColor Yellow
  & $gh auth login -h github.com -p https -w
}

$name = if ($env:GITHUB_REPO_NAME) { $env:GITHUB_REPO_NAME } else { "probashisathi" }
$hasOrigin = $false
$prevEap = $ErrorActionPreference
$ErrorActionPreference = "SilentlyContinue"
git remote get-url origin *> $null
if ($LASTEXITCODE -eq 0) { $hasOrigin = $true }
$ErrorActionPreference = $prevEap
if ($hasOrigin) {
  Write-Host "Remote origin already set. Pushing..." -ForegroundColor Cyan
  git push -u origin main
  exit 0
}

Write-Host "Creating public repo: $name" -ForegroundColor Cyan
& $gh repo create $name --public --source=. --remote=origin --push --description "Bangla-first migrant worker protection agent (ProbashiSathi)"
Write-Host "Done. Set GitHub secret DATABASE_URL for nightly backups (see DEPLOY.md)." -ForegroundColor Green