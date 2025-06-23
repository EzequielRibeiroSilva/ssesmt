# Script de inicialização rápida para SSESMT Docker
# Este script verifica e configura tudo automaticamente

Write-Host "🐳 SSESMT - Inicialização Docker" -ForegroundColor Blue
Write-Host "=================================" -ForegroundColor Blue
Write-Host ""

# Verificar se Docker está rodando
try {
    docker info | Out-Null
    Write-Host "✅ Docker está rodando" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker não está rodando!" -ForegroundColor Red
    Write-Host "Por favor, inicie o Docker Desktop e tente novamente." -ForegroundColor Yellow
    exit 1
}

# Verificar se arquivo .env existe
if (-not (Test-Path ".env")) {
    Write-Host "⚙️  Criando arquivo .env..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "✅ Arquivo .env criado!" -ForegroundColor Green
    Write-Host ""
    Write-Host "🔧 IMPORTANTE: Configure as variáveis no arquivo .env antes de continuar!" -ForegroundColor Yellow
    Write-Host "Principalmente o JWT_SECRET para segurança." -ForegroundColor Red
    Write-Host ""
    $continue = Read-Host "Deseja continuar mesmo assim? (s/N)"
    if ($continue -ne "s" -and $continue -ne "S") {
        Write-Host "Configuração cancelada. Edite o arquivo .env e execute novamente." -ForegroundColor Yellow
        exit 0
    }
}

# Perguntar modo de execução
Write-Host "Escolha o modo de execução:" -ForegroundColor Yellow
Write-Host "1. Desenvolvimento (hot reload, logs visíveis)" -ForegroundColor Cyan
Write-Host "2. Produção (otimizado, estável)" -ForegroundColor Green
Write-Host ""
$mode = Read-Host "Digite sua escolha (1 ou 2)"

switch ($mode) {
    "1" {
        Write-Host ""
        Write-Host "🚀 Iniciando em modo DESENVOLVIMENTO..." -ForegroundColor Blue
        Write-Host "Isso pode levar alguns minutos na primeira vez..." -ForegroundColor Yellow
        Write-Host ""
        
        # Iniciar desenvolvimento
        docker-compose -f docker-compose.dev.yml up -d
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Host "✅ SSESMT iniciado com sucesso!" -ForegroundColor Green
            Write-Host ""
            Write-Host "🌐 Acesse a aplicação:" -ForegroundColor Yellow
            Write-Host "   Frontend: http://localhost:5173" -ForegroundColor Cyan
            Write-Host "   Backend:  http://localhost:5002" -ForegroundColor Cyan
            Write-Host ""
            Write-Host "📝 Hot reload ativo - suas mudanças aparecerão automaticamente!" -ForegroundColor Green
            Write-Host ""
            Write-Host "Para ver logs: .\docker-manager.ps1 logs" -ForegroundColor Yellow
            Write-Host "Para parar:    .\docker-manager.ps1 dev-stop" -ForegroundColor Yellow
        } else {
            Write-Host "❌ Erro ao iniciar!" -ForegroundColor Red
        }
    }
    "2" {
        Write-Host ""
        Write-Host "🚀 Iniciando em modo PRODUÇÃO..." -ForegroundColor Blue
        Write-Host "Fazendo build das imagens..." -ForegroundColor Yellow
        Write-Host ""
        
        # Build e iniciar produção
        docker-compose build
        docker-compose up -d
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Host "✅ SSESMT iniciado com sucesso!" -ForegroundColor Green
            Write-Host ""
            Write-Host "🌐 Acesse a aplicação:" -ForegroundColor Yellow
            Write-Host "   Frontend: http://localhost:3000" -ForegroundColor Cyan
            Write-Host "   Backend:  http://localhost:5002" -ForegroundColor Cyan
            Write-Host ""
            Write-Host "Para ver logs: .\docker-manager.ps1 logs" -ForegroundColor Yellow
            Write-Host "Para parar:    .\docker-manager.ps1 stop" -ForegroundColor Yellow
        } else {
            Write-Host "❌ Erro ao iniciar!" -ForegroundColor Red
        }
    }
    default {
        Write-Host "❌ Opção inválida!" -ForegroundColor Red
        Write-Host "Use: .\docker-manager.ps1 help para ver todos os comandos" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "📚 Para mais comandos, use: .\docker-manager.ps1 help" -ForegroundColor Blue
