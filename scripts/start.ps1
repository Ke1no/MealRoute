# Start the packaged demo in Docker Desktop. Keep existing configuration and volumes.
[CmdletBinding()]
param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw 'Docker CLI not found. Start Docker Desktop and open a new terminal.'
    }
    docker info --format '{{.ServerVersion}}' | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop with Linux containers and try again.' }

    if (-not (Test-Path -LiteralPath .env)) {
        $bytes = New-Object byte[] 24
        $random = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $random.GetBytes($bytes) } finally { $random.Dispose() }
        $password = [BitConverter]::ToString($bytes).Replace('-', '')
        $settings = (Get-Content -Raw -LiteralPath .env.example).Replace('POSTGRES_PASSWORD=', "POSTGRES_PASSWORD=$password")
        New-Item -Path .env -ItemType File -Value $settings | Out-Null
    }
    docker compose up --build -d
    if ($LASTEXITCODE -ne 0) { throw 'Compose could not start MealRoute.' }
    $binding = docker compose port app 8080
    if ($LASTEXITCODE -ne 0 -or $binding -notmatch '^127\.0\.0\.1:(\d+)$') {
        throw 'Expected the application to be bound to localhost. Check docker compose ps.'
    }
    $url = "http://127.0.0.1:$($Matches[1])"
    foreach ($attempt in 1..60) {
        try {
            $health = Invoke-RestMethod -Uri "$url/health" -TimeoutSec 2
            if ($health.status -eq 'ok') {
                Write-Host "MealRoute is ready at $url"
                if (-not $NoBrowser) { Start-Process -FilePath $url }
                return
            }
        } catch { Start-Sleep -Seconds 2 }
    }
    docker compose logs --tail 50 app
    throw 'MealRoute failed its startup health check.'
} finally {
    Pop-Location
}
