$ErrorActionPreference = 'Stop'
$siteRoot = Join-Path $PSScriptRoot 'site_org'
$port = 8799

if (-not (Test-Path (Join-Path $siteRoot 'home.html'))) {
    throw "site_org/home.html was not found beside this script. Extract the full ZIP without changing the folder structure."
}

$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) {
    throw 'Python was not found. Install Python or run: py -m http.server 8799 --directory site_org'
}

$listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener) {
    throw "Port $port is already in use (PID $($listener.OwningProcess)). Close the existing local server or use another port."
}

Write-Host ''
Write-Host 'Taqareer Platform - local site_org preview' -ForegroundColor Cyan
Write-Host "Site folder: $siteRoot"
Write-Host "Open: http://localhost:$port/home.html" -ForegroundColor Green
Write-Host 'Keep this PowerShell window open while testing. Press Ctrl+C to stop the server.' -ForegroundColor Yellow
Write-Host ''

& $python.Source -m http.server $port --bind 127.0.0.1 --directory $siteRoot
