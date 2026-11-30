[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'

$rootDir = Split-Path -Parent $PSScriptRoot

$vscodeExe = Join-Path $env:LOCALAPPDATA 'Programs\Microsoft VS Code\Code.exe'
if (Test-Path -LiteralPath $vscodeExe) {
    Start-Process -FilePath $vscodeExe -ArgumentList @("`"$rootDir`"")
} else {
    $codeCmd = Get-Command code -ErrorAction SilentlyContinue
    if (-not $codeCmd) {
        Write-Host '[ERRO] Visual Studio Code nao encontrado.' -ForegroundColor Red
        exit 1
    }
    & $codeCmd.Source $rootDir
}
