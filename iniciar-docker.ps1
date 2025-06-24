# Script de inicializacao rapida para SSESMT Docker
# Este script verifica e configura tudo automaticamente

Write-Host "Docker SSESMT - Inicializacao" -ForegroundColor Blue
Write-Host "==============================" -ForegroundColor Blue
Write-Host ""

# Verificar se Docker esta rodando
try {
    docker info | Out-Null
    Write-Host "Docker esta rodando" -ForegroundColor Green
} catch {
    Write-Host "Docker nao esta rodando!" -ForegroundColor Red
    Write-Host "Por favor, inicie o Docker Desktop e tente novamente." -ForegroundColor Yellow
    exit 1
}

# Verificar se arquivo .env existe
if (-not (Test-Path ".env")) {
    Write-Host "Criando arquivo .env..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "Arquivo .env criado!" -ForegroundColor Green
    Write-Host ""
    Write-Host "IMPORTANTE: Configure as variaveis no arquivo .env!" -ForegroundColor Yellow
    Write-Host "Principalmente o JWT_SECRET para seguranca." -ForegroundColor Red
    Write-Host ""
    $continue = Read-Host "Deseja continuar mesmo assim? (s/N)"
    if ($continue -ne "s" -and $continue -ne "S") {
        Write-Host "Configuracao cancelada. Edite o arquivo .env e execute novamente." -ForegroundColor Yellow
        exit 0
    }
}

# Perguntar modo de execucao
Write-Host "Escolha o modo de execucao:" -ForegroundColor Yellow
Write-Host "1. Desenvolvimento (hot reload)" -ForegroundColor Cyan
Write-Host "2. Producao (otimizado)" -ForegroundColor Green
Write-Host ""
$mode = Read-Host "Digite sua escolha (1 ou 2)"

switch ($mode) {
    "1" {
        Write-Host ""
        Write-Host "Iniciando em modo DESENVOLVIMENTO..." -ForegroundColor Blue
        Write-Host "Aguarde, pode levar alguns minutos..." -ForegroundColor Yellow
        Write-Host ""
        
        docker-compose -f docker-compose.dev.yml up -d
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Host "SSESMT iniciado com sucesso!" -ForegroundColor Green
            Write-Host ""
            Write-Host "Acesse:" -ForegroundColor Yellow
            Write-Host "   Frontend: http://localhost:5173" -ForegroundColor Cyan
            Write-Host "   Backend:  http://localhost:5002" -ForegroundColor Cyan
            Write-Host ""
            Write-Host "Hot reload ativo!" -ForegroundColor Green
        } else {
            Write-Host "Erro ao iniciar!" -ForegroundColor Red
        }
    }
    "2" {
        Write-Host ""
        Write-Host "Iniciando em modo PRODUCAO..." -ForegroundColor Blue
        Write-Host "Fazendo build das imagens..." -ForegroundColor Yellow
        Write-Host ""
        
        docker-compose build
        docker-compose up -d
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Host "SSESMT iniciado com sucesso!" -ForegroundColor Green
            Write-Host ""
            Write-Host "Acesse:" -ForegroundColor Yellow
            Write-Host "   Frontend: http://localhost:3000" -ForegroundColor Cyan
            Write-Host "   Backend:  http://localhost:5002" -ForegroundColor Cyan
        } else {
            Write-Host "Erro ao iniciar!" -ForegroundColor Red
        }
    }
    default {
        Write-Host "Opcao invalida!" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Para mais comandos, use: .\docker-manager.ps1 help" -ForegroundColor Blue
