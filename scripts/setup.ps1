Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "  Crime Assist Project Setup & Migration " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# 1. Check Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Node.js is not installed. Please install Node.js v18+." -ForegroundColor Red
    exit 1
}
Write-Host "Node.js Version: $(node -v)" -ForegroundColor Green

# 2. Check workspace directories
$frontendPath = Join-Path $PSScriptRoot "..\frontend"
if (Test-Path $frontendPath) {
    Set-Location $frontendPath
    Write-Host "Installing dependencies in frontend directory..." -ForegroundColor Yellow
    npm install
} else {
    Write-Host "Error: Frontend directory not found." -ForegroundColor Red
    exit 1
}

# 3. Check .env.local
$envPath = Join-Path $frontendPath ".env.local"
$envExamplePath = Join-Path $frontendPath ".env.example"

if (-not (Test-Path $envPath)) {
    if (Test-Path $envExamplePath) {
        Copy-Item $envExamplePath $envPath
        Write-Host "Created .env.local from .env.example. Please update credentials." -ForegroundColor Yellow
    }
} else {
    Write-Host ".env.local configuration file verified." -ForegroundColor Green
}

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Setup completed! Run 'npm run dev' inside 'frontend' to start." -ForegroundColor Green
Write-Host "Then visit http://localhost:3000/setup to initialize system database and taxonomy." -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
