# Script de teste para verificar configurações de ambiente
# Uso: .\test-env.ps1

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "    SSESMT Frontend - Teste de Ambiente" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

# Verificar se estamos no diretório correto
if (-not (Test-Path "package.json")) {
    Write-Host "❌ Erro: Execute este script no diretório do frontend" -ForegroundColor Red
    exit 1
}

Write-Host "`n🔍 Verificando arquivos de configuração..." -ForegroundColor Yellow

# Verificar arquivos de ambiente
$envFiles = @(".env", ".env.development", ".env.production", ".env.example")
foreach ($file in $envFiles) {
    if (Test-Path $file) {
        Write-Host "✅ $file encontrado" -ForegroundColor Green
        
        # Mostrar conteúdo da API URL
        $apiUrl = Select-String -Path $file -Pattern "VITE_API_URL" | Select-Object -First 1
        if ($apiUrl) {
            Write-Host "   $($apiUrl.Line)" -ForegroundColor Cyan
        }
    } else {
        Write-Host "❌ $file não encontrado" -ForegroundColor Red
    }
}

Write-Host "`n🔍 Verificando arquivos de configuração..." -ForegroundColor Yellow

# Verificar arquivos importantes
$configFiles = @(
    "env-config.js",
    "vite.config.js",
    "src/hooks/useEnvironment.js",
    "src/components/EnvironmentDebug.jsx",
    "src/services/api.js"
)

foreach ($file in $configFiles) {
    if (Test-Path $file) {
        Write-Host "✅ $file encontrado" -ForegroundColor Green
    } else {
        Write-Host "❌ $file não encontrado" -ForegroundColor Red
    }
}

Write-Host "`n🔍 Verificando scripts do package.json..." -ForegroundColor Yellow

# Verificar scripts
$packageJson = Get-Content "package.json" | ConvertFrom-Json
$expectedScripts = @("dev:local", "dev:server", "start:local", "start:server", "build:dev", "build:prod")

foreach ($script in $expectedScripts) {
    if ($packageJson.scripts.$script) {
        Write-Host "✅ Script '$script' encontrado" -ForegroundColor Green
    } else {
        Write-Host "❌ Script '$script' não encontrado" -ForegroundColor Red
    }
}

Write-Host "`n📋 Resumo dos comandos disponíveis:" -ForegroundColor Yellow
Write-Host "   npm run dev:local    - Desenvolvimento com localhost" -ForegroundColor Cyan
Write-Host "   npm run dev:server   - Desenvolvimento com servidor" -ForegroundColor Cyan
Write-Host "   npm run start:local  - Iniciar com localhost" -ForegroundColor Cyan
Write-Host "   npm run start:server - Iniciar with servidor" -ForegroundColor Cyan
Write-Host "   npm run build:dev    - Build para desenvolvimento" -ForegroundColor Cyan
Write-Host "   npm run build:prod   - Build para produção" -ForegroundColor Cyan

Write-Host "`n🔧 Scripts de troca de ambiente:" -ForegroundColor Yellow
Write-Host "   .\switch-env.ps1 local   - Trocar para localhost" -ForegroundColor Cyan
Write-Host "   .\switch-env.ps1 server  - Trocar para servidor" -ForegroundColor Cyan

Write-Host "`n📚 Documentação:" -ForegroundColor Yellow
Write-Host "   README-ENV.md - Guia completo de configuração" -ForegroundColor Cyan

Write-Host "`n✅ Teste concluído!" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Cyan
