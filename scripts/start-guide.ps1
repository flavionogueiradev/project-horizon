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
    Write-Host '  Set-Location app' -ForegroundColor Gray
    Write-Host '  npm install' -ForegroundColor Gray
    exit 1
}

function Get-ServerResponse {
    try {
        return Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
    } catch {
        return $null
    }
}

function Test-IsProjectHorizonResponse($resp) {
    if (-not $resp) { return $false }
    return ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400 -and ($resp.Content -match 'Project Horizon'))
}

$existingResp = Get-ServerResponse
if ($existingResp -and -not (Test-IsProjectHorizonResponse $existingResp)) {
    Write-Host "[ERRO] A porta $port ja esta ocupada por outro servico que nao e o Project Horizon." -ForegroundColor Red
    Write-Host "Encerre o processo na porta $port ou suba manualmente em outra porta (ex.: Set-Location app; npm run dev -- --port 5174)." -ForegroundColor Yellow
    exit 1
}

if (-not (Test-IsProjectHorizonResponse $existingResp)) {
    Write-Host "[Project Horizon] Iniciando servidor local do 2o monitor na porta $port..." -ForegroundColor Cyan
    $proc = Start-Process -FilePath 'cmd.exe' `
        -ArgumentList @('/c', 'npm', 'run', 'dev', '--', '--port', "$port", '--strictPort') `
        -WorkingDirectory $appDir `
        -WindowStyle Minimized `
        -PassThru

    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        if ($proc.HasExited) {
            Write-Host "[ERRO] O processo do servidor Vite encerrou inesperadamente (codigo $($proc.ExitCode))." -ForegroundColor Red
            Write-Host "Rode 'Set-Location app; npm run dev' manualmente para ver os detalhes do erro." -ForegroundColor Yellow
            exit 1
        }
        Start-Sleep -Milliseconds 500
        if (Test-IsProjectHorizonResponse (Get-ServerResponse)) {
            $ready = $true
            break
        }
    }

    if (-not $ready) {
        Write-Host '[ERRO] O servidor Vite nao respondeu com a assinatura do Project Horizon a tempo.' -ForegroundColor Red
        exit 1
    }
}

$hasAiKey = [bool]$env:NVIDIA_API_KEY -or [bool]([Environment]::GetEnvironmentVariable('NVIDIA_API_KEY', 'User'))
if (-not $hasAiKey) {
    Write-Host '[Dica] Monitor IA desligado. Para ligar: dois cliques em scripts\ligar-ia.cmd e cole a chave da NVIDIA' -ForegroundColor DarkGray
}

Write-Host "[Project Horizon] Abrindo $url no navegador para o 2o monitor..." -ForegroundColor Green
Start-Process $url
