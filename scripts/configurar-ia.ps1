# Guarda a chave da NVIDIA com seguranca para o Monitor IA do Project Horizon.
# - A chave e digitada/colada sem aparecer na tela (Read-Host -AsSecureString).
# - Fica salva so na SUA conta do Windows (variavel de usuario NVIDIA_API_KEY).
# - Nunca vai para o navegador, para o codigo ou para o Git: quem usa e o servidor local.
#
# Uso (na pasta do projeto):
#   powershell -ExecutionPolicy Bypass -File scripts\configurar-ia.ps1           -> salvar/trocar a chave
#   powershell -ExecutionPolicy Bypass -File scripts\configurar-ia.ps1 -Remover  -> apagar a chave
param([switch]$Remover)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'
$varName = 'NVIDIA_API_KEY'

# Se alguem colar a chave aqui dentro (no lugar do nome acima), o script aproveita e depois limpa:
# este arquivo vai para o Git, entao a chave nao pode ficar nele.
$pastedKey = $null
if ($varName -match '^nvapi-') {
    $pastedKey = $varName
    $varName = 'NVIDIA_API_KEY'
}
function Clear-PastedKey {
    $text = [IO.File]::ReadAllText($PSCommandPath)
    $clean = [regex]::Replace($text, '(?m)^(\$varName = )''nvapi-[^'']*''', '$1''NVIDIA_API_KEY''')
    if ($clean -ne $text) { [IO.File]::WriteAllText($PSCommandPath, $clean) }
}
$baseUrl = 'https://integrate.api.nvidia.com/v1'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

if ($Remover) {
    [Environment]::SetEnvironmentVariable($varName, $null, 'User')
    if ($pastedKey) { Clear-PastedKey }
    Write-Host '[IA] Chave removida da sua conta do Windows.' -ForegroundColor Green
    Write-Host 'Se o app estiver aberto, a IA desliga sozinha em ate 20 segundos.' -ForegroundColor Gray
    Write-Host 'Obs.: se voce tambem colocou a chave em app\.env.local, apague a linha de la.' -ForegroundColor Gray
    exit 0
}

Write-Host ''
Write-Host '=== Project Horizon - ligar o Monitor IA (NVIDIA) ===' -ForegroundColor Cyan
Write-Host 'A chave fica guardada so na sua conta do Windows (variavel de usuario NVIDIA_API_KEY).'
Write-Host 'Ela nao aparece na tela, nao vai para o navegador e nao entra no Git.'
Write-Host 'Gere/copie a chave em https://build.nvidia.com (ela comeca com nvapi-).'
Write-Host ''

if ($pastedKey) {
    Write-Host 'Achei a chave colada dentro deste arquivo. Vou usar essa e limpar o arquivo no final.' -ForegroundColor Cyan
    $key = $pastedKey
} else {
    $secure = Read-Host -Prompt 'Cole a chave e aperte Enter (nada aparece enquanto voce cola, e normal)' -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
}
# Tira espacos, quebras de linha e aspas coladas sem querer.
$key = ($key -replace '\s', '').Trim('"', "'")

if ([string]::IsNullOrEmpty($key)) {
    Write-Host '[ERRO] Nenhuma chave foi colada. Nada foi alterado.' -ForegroundColor Red
    exit 1
}

if ($key -notmatch '^nvapi-[A-Za-z0-9_-]{20,}$') {
    Write-Host '[AVISO] Isso nao parece uma chave da NVIDIA (o esperado e nvapi-...).' -ForegroundColor Yellow
    $answer = Read-Host 'Salvar mesmo assim? (s/N)'
    if ($answer -notmatch '^[sS]') {
        Write-Host 'Nada foi alterado.'
        exit 1
    }
}

function Get-HttpStatus($errorRecord) {
    try { return [int]$errorRecord.Exception.Response.StatusCode } catch { return $null }
}

$headers = @{ Authorization = "Bearer $key"; Accept = 'application/json' }
$tested = $false
Write-Host 'Testando a chave na NVIDIA (pedido minimo de 1 token)...' -ForegroundColor Cyan
try {
    $list = Invoke-RestMethod -Uri "$baseUrl/models" -Headers $headers -TimeoutSec 20
    $ids = @($list.data | ForEach-Object { $_.id })
    $preferidos = @('meta/llama-3.1-8b-instruct', 'meta/llama-3.3-70b-instruct', 'meta/llama-3.1-70b-instruct')
    $model = $preferidos | Where-Object { $ids -contains $_ } | Select-Object -First 1
    if (-not $model) { $model = $ids | Where-Object { $_ -match 'instruct' } | Select-Object -First 1 }
    if (-not $model) { throw 'Nenhum modelo de chat encontrado na lista.' }

    $body = @{
        model      = $model
        messages   = @(@{ role = 'user'; content = 'ok' })
        max_tokens = 1
    } | ConvertTo-Json -Depth 5
    $null = Invoke-RestMethod -Uri "$baseUrl/chat/completions" -Method Post -Headers $headers -ContentType 'application/json' -Body $body -TimeoutSec 60
    Write-Host "[OK] A NVIDIA aceitou a chave ($($ids.Count) modelos na sua conta; teste feito com $model)." -ForegroundColor Green
    $tested = $true
} catch {
    $status = Get-HttpStatus $_
    if ($status -eq 401 -or $status -eq 403) {
        Write-Host '[ERRO] A NVIDIA recusou a chave (nao autorizada). Confira se copiou a chave inteira. Nada foi salvo.' -ForegroundColor Red
        $key = $null
        exit 1
    }
    if ($status) {
        Write-Host "[AVISO] A NVIDIA respondeu com erro $status no teste; a chave sera salva mesmo assim." -ForegroundColor Yellow
    } else {
        Write-Host '[AVISO] Nao consegui testar agora (sem internet ou NVIDIA instavel); a chave sera salva mesmo assim.' -ForegroundColor Yellow
    }
}

[Environment]::SetEnvironmentVariable($varName, $key, 'User')
if ($pastedKey) {
    if ([Environment]::GetEnvironmentVariable($varName, 'User') -eq $key) {
        Clear-PastedKey
        Write-Host '[IA] Arquivo limpo: a chave nao esta mais dentro do script.' -ForegroundColor Green
    }
    $pastedKey = $null
}
$key = $null
$headers = $null

Write-Host ''
Write-Host '[IA] Chave salva na sua conta do Windows.' -ForegroundColor Green
if (-not $tested) {
    Write-Host 'Depois, teste no app: Configuracoes > Monitor IA > Testar conexao.' -ForegroundColor Gray
}
Write-Host 'Se o app ja estava aberto, a IA liga sozinha em ate 20 segundos. Senao, rode scripts\start-guide.ps1.' -ForegroundColor Gray
Write-Host 'Para trocar a chave, rode este script de novo. Para apagar: acrescente -Remover.' -ForegroundColor Gray
