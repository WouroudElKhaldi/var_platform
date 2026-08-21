<#
.SYNOPSIS
  Starts the web dev server and exposes it through an ngrok tunnel, for showing
  a client preview of the frontend.

.DESCRIPTION
  This is the script referenced by web/vite.config.ts (the DEMO_TUNNEL block)
  and web/src/components/auth/ProtectedRoute.tsx (VITE_DEMO_MODE).

  It sets two shell env vars for the dev server process only — nothing is
  committed, and `vite build` / nginx.conf are unaffected:

    DEMO_TUNNEL=1      -> vite binds 0.0.0.0 and allows *.ngrok-free.app hosts
    VITE_DEMO_MODE=true -> ProtectedRoute renders children without a session,
                           so the client can browse /my-account, /my-reports,
                           /submit-claim and the dashboard with no backend running.

  NOTE: while the tunnel is up, the dev-only write API in
  web/vite-plugins/dev-data-api.ts is publicly reachable — anyone with the URL
  can create/edit/delete rows in web/src/mocks/data/*.json. That's intentional
  for a demo (the client can try dashboard CRUD), but stop the tunnel when done.

.EXAMPLE
  .\scripts\demo.ps1
  .\scripts\demo.ps1 -Port 5174
#>
[CmdletBinding()]
param(
  [int]$Port = 5173,
  [string]$NgrokPath = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\Ngrok.Ngrok_Microsoft.Winget.Source_8wekyb3d8bbwe\ngrok.exe"
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$web  = Join-Path $repo 'web'

if (-not (Test-Path $NgrokPath)) {
  $onPath = Get-Command ngrok -ErrorAction SilentlyContinue
  if ($onPath) { $NgrokPath = $onPath.Source }
  else { throw "ngrok not found at $NgrokPath and not on PATH. Install it, or pass -NgrokPath." }
}

if (-not (Test-Path (Join-Path $web 'node_modules'))) {
  Write-Host 'Installing web dependencies (npm ci)...' -ForegroundColor Yellow
  Push-Location $web; npm ci; Pop-Location
}

$env:DEMO_TUNNEL    = '1'
$env:VITE_DEMO_MODE = 'true'

Write-Host "Starting Vite dev server on port $Port..." -ForegroundColor Cyan
$vite = Start-Process -FilePath 'npm' -ArgumentList @('run','dev','--','--port',"$Port",'--strictPort') `
                      -WorkingDirectory $web -PassThru -NoNewWindow

# Wait for the dev server to actually accept connections before tunnelling to it.
$ready = $false
foreach ($i in 1..60) {
  try {
    Invoke-WebRequest "http://127.0.0.1:$Port" -UseBasicParsing -TimeoutSec 2 | Out-Null
    $ready = $true; break
  } catch { Start-Sleep -Seconds 1 }
}
if (-not $ready) { Stop-Process -Id $vite.Id -Force; throw "Dev server did not come up on port $Port." }

Write-Host 'Dev server is up. Opening ngrok tunnel...' -ForegroundColor Cyan
$ngrok = Start-Process -FilePath $NgrokPath `
                       -ArgumentList @('http', "$Port", '--log', 'stdout', '--log-format', 'logfmt') `
                       -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $env:TEMP 'var-ngrok.log')

# ngrok's local API reports the assigned public URL once the tunnel is established.
$publicUrl = $null
foreach ($i in 1..30) {
  try {
    $t = Invoke-RestMethod 'http://127.0.0.1:4040/api/tunnels' -TimeoutSec 2
    $publicUrl = ($t.tunnels | Where-Object { $_.proto -eq 'https' } | Select-Object -First 1).public_url
    if ($publicUrl) { break }
  } catch { Start-Sleep -Seconds 1 }
}

if ($publicUrl) {
  Write-Host ''
  Write-Host '  Share this link with the client:' -ForegroundColor Green
  Write-Host "  $publicUrl" -ForegroundColor Green
  Write-Host "  Dashboard: $publicUrl/dashboard" -ForegroundColor Green
  Write-Host ''
  Write-Host '  ngrok inspector: http://127.0.0.1:4040' -ForegroundColor DarkGray
} else {
  Write-Warning 'Tunnel started but no public URL was reported — check http://127.0.0.1:4040'
}

Write-Host 'Press Ctrl+C to stop both the tunnel and the dev server.' -ForegroundColor Yellow
try   { Wait-Process -Id $vite.Id }
finally {
  foreach ($p in @($ngrok, $vite)) {
    if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
  }
}
