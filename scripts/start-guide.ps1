[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'

$rootDir = Split-Path -Parent $PSScriptRoot
$appDir = Join-Path $rootDir 'app'
$nodeModulesDir = Join-Path $appDir 'node_modules'
$port = 5173
$url = "http://localhost:$port/"

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host '[ERRO] "npm" nao foi encontrado no PATH. Instale o Node.js LTS (v20+) e reabra o terminal.' -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $nodeModulesDir)) {
    Write-Host "[ERRO] Dependencias nao instaladas em '$appDir'." -ForegroundColor Red
    Write-Host 'Execute primeiro:' -ForegroundColor Yellow
    Write-Host '  cd app' -ForegroundColor Gray
    Write-Host '  npm install' -ForegroundColor Gray
    exit 1
}

function Test-PortInUse {
    try {
        $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
        return $resp
    } catch {
        return $null
    }
}

function Test-GuideServer {
    $resp = Test-PortInUse
    if (-not $resp) { return $false }
    return ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400 -and ($resp.Content -match 'Project Horizon'))
}

$existingResp = Test-PortInUse
if ($existingResp -and -not ($existingResp.Content -match 'Project Horizon')) {
    Write-Host "[ERRO] A porta $port ja esta ocupada por outro servico que nao e o Project Horizon." -ForegroundColor Red
    Write-Host "Encerre o processo na porta $port ou suba manualmente em outra porta (ex.: cd app; npm run dev -- --port 5174)." -ForegroundColor Yellow
    exit 1
}

if (-not (Test-GuideServer)) {
    Write-Host "[Project Horizon] Iniciando servidor local do 2o monitor na porta $port..." -ForegroundColor Cyan
    Start-Process -FilePath 'cmd.exe' `
        -ArgumentList @('/c', 'npm', 'run', 'dev', '--', '--port', "$port", '--strictPort') `
        -WorkingDirectory $appDir `
        -WindowStyle Minimized

    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Milliseconds 500
        if (Test-GuideServer) {
            $ready = $true
            break
        }
    }

    if (-not $ready) {
        Write-Host '[ERRO] O servidor Vite nao respondeu com a assinatura do Project Horizon a tempo.' -ForegroundColor Red
        exit 1
    }
}

Write-Host "[Project Horizon] Abrindo $url no navegador para o 2o monitor..." -ForegroundColor Green
Start-Process $url
