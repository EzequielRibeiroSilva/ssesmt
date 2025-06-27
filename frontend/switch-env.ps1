# Script PowerShell para trocar ambiente do frontend SSESMT
# Uso: .\switch-env.ps1 [local|server|dev|prod]

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("local", "server", "dev", "prod", "development", "production")]
    [string]$Environment
)

# Cores para output
$Green = "Green"
$Yellow = "Yellow"
$Red = "Red"
$Cyan = "Cyan"

# Função para exibir banner
function Show-Banner {
    Write-Host "================================================" -ForegroundColor $Cyan
    Write-Host "    SSESMT Frontend - Troca de Ambiente" -ForegroundColor $Cyan
    Write-Host "================================================" -ForegroundColor $Cyan
}

# Função para copiar arquivo de ambiente
function Copy-EnvFile {
    param($Source, $Target)
    
    if (Test-Path $Source) {
        Copy-Item $Source $Target -Force
        Write-Host "✅ Arquivo copiado: $Source -> $Target" -ForegroundColor $Green
        return $true
    } else {
        Write-Host "❌ Arquivo não encontrado: $Source" -ForegroundColor $Red
        return $false
    }
}

# Função para exibir configuração atual
function Show-CurrentConfig {
    if (Test-Path ".env") {
        Write-Host "`n📋 Configuração atual:" -ForegroundColor $Yellow
        $apiUrl = Select-String -Path ".env" -Pattern "VITE_API_URL" | Select-Object -First 1
        if ($apiUrl) {
            Write-Host "   $($apiUrl.Line)" -ForegroundColor $Cyan
        }
    }
}

# Início do script
Show-Banner

# Normalizar entrada
$env = $Environment.ToLower()
switch ($env) {
    { $_ -in @("local", "dev", "development") } {
        $targetEnv = "development"
        $displayName = "Desenvolvimento (Localhost)"
    }
    { $_ -in @("server", "prod", "production") } {
        $targetEnv = "production"
        $displayName = "Produção (Servidor)"
    }
}

Write-Host "`n🔄 Trocando para ambiente: $displayName" -ForegroundColor $Yellow

# Verificar se estamos no diretório correto
if (-not (Test-Path "package.json")) {
    Write-Host "❌ Erro: Execute este script no diretório do frontend" -ForegroundColor $Red
    exit 1
}

# Fazer backup do .env atual
if (Test-Path ".env") {
    $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
    Copy-Item ".env" ".env.backup.$timestamp" -Force
    Write-Host "💾 Backup criado: .env.backup.$timestamp" -ForegroundColor $Yellow
}

# Copiar arquivo de ambiente apropriado
$sourceFile = ".env.$targetEnv"
$success = Copy-EnvFile $sourceFile ".env"

if ($success) {
    Write-Host "`n✅ Ambiente alterado com sucesso!" -ForegroundColor $Green
    Show-CurrentConfig
    
    Write-Host "`n🚀 Para iniciar o frontend:" -ForegroundColor $Yellow
    Write-Host "   npm run dev" -ForegroundColor $Cyan
    Write-Host "   # ou" -ForegroundColor $Cyan
    Write-Host "   npm run start" -ForegroundColor $Cyan
    
    Write-Host "`n📝 Scripts específicos disponíveis:" -ForegroundColor $Yellow
    Write-Host "   npm run dev:local   - Forçar localhost" -ForegroundColor $Cyan
    Write-Host "   npm run dev:server  - Forçar servidor" -ForegroundColor $Cyan
} else {
    Write-Host "`n❌ Falha ao trocar ambiente" -ForegroundColor $Red
    exit 1
}

Write-Host "`n================================================" -ForegroundColor $Cyan
