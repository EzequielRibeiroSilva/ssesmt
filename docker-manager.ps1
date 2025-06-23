# Script PowerShell para gerenciar o Docker do projeto SSESMT
# Uso: .\docker-manager.ps1 [comando]

param(
    [Parameter(Position=0)]
    [string]$Command = "help"
)

# Cores para output
$Green = "Green"
$Red = "Red"
$Yellow = "Yellow"
$Blue = "Blue"

function Write-ColorOutput {
    param([string]$Message, [string]$Color = "White")
    Write-Host $Message -ForegroundColor $Color
}

function Show-Help {
    Write-ColorOutput "=== SSESMT Docker Manager ===" $Blue
    Write-ColorOutput ""
    Write-ColorOutput "Comandos disponíveis:" $Yellow
    Write-ColorOutput "  start       - Iniciar todos os serviços (produção)"
    Write-ColorOutput "  stop        - Parar todos os serviços"
    Write-ColorOutput "  restart     - Reiniciar todos os serviços"
    Write-ColorOutput "  dev         - Iniciar em modo desenvolvimento (hot reload)"
    Write-ColorOutput "  dev-stop    - Parar serviços de desenvolvimento"
    Write-ColorOutput "  build       - Fazer build das imagens"
    Write-ColorOutput "  rebuild     - Rebuild completo (sem cache)"
    Write-ColorOutput "  logs        - Mostrar logs dos serviços"
    Write-ColorOutput "  status      - Mostrar status dos containers"
    Write-ColorOutput "  clean       - Limpar containers e volumes"
    Write-ColorOutput "  setup       - Configuração inicial"
    Write-ColorOutput "  backup      - Fazer backup do banco de dados"
    Write-ColorOutput "  help        - Mostrar esta ajuda"
    Write-ColorOutput ""
    Write-ColorOutput "Exemplos:" $Yellow
    Write-ColorOutput "  .\docker-manager.ps1 start          # Produção"
    Write-ColorOutput "  .\docker-manager.ps1 dev            # Desenvolvimento"
    Write-ColorOutput "  .\docker-manager.ps1 logs backend   # Ver logs"
    Write-ColorOutput "  .\docker-manager.ps1 rebuild        # Rebuild completo"
}

function Test-DockerInstalled {
    try {
        docker --version | Out-Null
        docker-compose --version | Out-Null
        return $true
    }
    catch {
        Write-ColorOutput "❌ Docker ou Docker Compose não estão instalados!" $Red
        Write-ColorOutput "Instale o Docker Desktop: https://www.docker.com/products/docker-desktop" $Yellow
        return $false
    }
}

function Test-EnvFile {
    if (-not (Test-Path ".env")) {
        Write-ColorOutput "⚠️  Arquivo .env não encontrado!" $Yellow
        Write-ColorOutput "Copiando .env.example para .env..." $Blue
        Copy-Item ".env.example" ".env"
        Write-ColorOutput "✅ Arquivo .env criado. Configure as variáveis conforme necessário." $Green
        Write-ColorOutput "Edite o arquivo .env antes de continuar." $Yellow
        return $false
    }
    return $true
}

function Start-Services {
    Write-ColorOutput "🚀 Iniciando serviços SSESMT..." $Blue
    docker-compose up -d
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Serviços iniciados com sucesso!" $Green
        Write-ColorOutput "Frontend: http://localhost:3000" $Yellow
        Write-ColorOutput "Backend API: http://localhost:5002" $Yellow
        Show-Status
    } else {
        Write-ColorOutput "❌ Erro ao iniciar serviços!" $Red
    }
}

function Stop-Services {
    Write-ColorOutput "🛑 Parando serviços SSESMT..." $Blue
    docker-compose down
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Serviços parados com sucesso!" $Green
    } else {
        Write-ColorOutput "❌ Erro ao parar serviços!" $Red
    }
}

function Restart-Services {
    Write-ColorOutput "🔄 Reiniciando serviços SSESMT..." $Blue
    docker-compose restart
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Serviços reiniciados com sucesso!" $Green
        Show-Status
    } else {
        Write-ColorOutput "❌ Erro ao reiniciar serviços!" $Red
    }
}

function Start-Development {
    Write-ColorOutput "🚀 Iniciando serviços em modo desenvolvimento..." $Blue
    Write-ColorOutput "Isso inclui hot reload para frontend e backend." $Yellow
    docker-compose -f docker-compose.dev.yml up -d
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Serviços de desenvolvimento iniciados!" $Green
        Write-ColorOutput "Frontend (dev): http://localhost:5173" $Yellow
        Write-ColorOutput "Backend API (dev): http://localhost:5002" $Yellow
        Write-ColorOutput "Hot reload ativo - suas mudanças serão refletidas automaticamente!" $Green
        Show-Development-Status
    } else {
        Write-ColorOutput "❌ Erro ao iniciar serviços de desenvolvimento!" $Red
    }
}

function Stop-Development {
    Write-ColorOutput "🛑 Parando serviços de desenvolvimento..." $Blue
    docker-compose -f docker-compose.dev.yml down
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Serviços de desenvolvimento parados!" $Green
    } else {
        Write-ColorOutput "❌ Erro ao parar serviços de desenvolvimento!" $Red
    }
}

function Show-Development-Status {
    Write-ColorOutput "📊 Status dos containers de desenvolvimento:" $Blue
    docker-compose -f docker-compose.dev.yml ps
}

function Build-Images {
    Write-ColorOutput "🔨 Fazendo build das imagens..." $Blue
    docker-compose build
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Build concluído com sucesso!" $Green
    } else {
        Write-ColorOutput "❌ Erro no build!" $Red
    }
}

function Rebuild-Images {
    Write-ColorOutput "🔨 Fazendo rebuild completo (sem cache)..." $Blue
    docker-compose build --no-cache
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Rebuild concluído com sucesso!" $Green
    } else {
        Write-ColorOutput "❌ Erro no rebuild!" $Red
    }
}

function Show-Logs {
    param([string]$Service = "")
    
    if ($Service) {
        Write-ColorOutput "📋 Mostrando logs do serviço: $Service" $Blue
        docker-compose logs -f $Service
    } else {
        Write-ColorOutput "📋 Mostrando logs de todos os serviços..." $Blue
        docker-compose logs -f
    }
}

function Show-Status {
    Write-ColorOutput "📊 Status dos containers:" $Blue
    docker-compose ps
}

function Clean-Environment {
    Write-ColorOutput "🧹 Limpando ambiente Docker..." $Yellow
    Write-ColorOutput "Isso irá remover containers, volumes e imagens não utilizadas." $Red
    $confirmation = Read-Host "Tem certeza? (s/N)"
    
    if ($confirmation -eq "s" -or $confirmation -eq "S") {
        docker-compose down -v --remove-orphans
        docker system prune -f
        Write-ColorOutput "✅ Ambiente limpo!" $Green
    } else {
        Write-ColorOutput "❌ Operação cancelada." $Yellow
    }
}

function Setup-Environment {
    Write-ColorOutput "⚙️  Configuração inicial do ambiente..." $Blue
    
    if (-not (Test-EnvFile)) {
        return
    }
    
    Write-ColorOutput "Fazendo build das imagens..." $Blue
    Build-Images
    
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Setup concluído! Use 'start' para iniciar os serviços." $Green
    } else {
        Write-ColorOutput "❌ Erro no setup!" $Red
    }
}

function Backup-Database {
    Write-ColorOutput "💾 Fazendo backup do banco de dados..." $Blue
    $timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
    $backupFile = "backup_$timestamp.sql"
    
    docker-compose exec backend npm run backup:create
    if ($LASTEXITCODE -eq 0) {
        Write-ColorOutput "✅ Backup criado com sucesso!" $Green
    } else {
        Write-ColorOutput "❌ Erro ao criar backup!" $Red
    }
}

# Verificar se Docker está instalado
if (-not (Test-DockerInstalled)) {
    exit 1
}

# Executar comando baseado no parâmetro
switch ($Command.ToLower()) {
    "start" {
        if (Test-EnvFile) { Start-Services }
    }
    "stop" { Stop-Services }
    "restart" { Restart-Services }
    "dev" {
        if (Test-EnvFile) { Start-Development }
    }
    "dev-stop" { Stop-Development }
    "build" { Build-Images }
    "rebuild" { Rebuild-Images }
    "logs" {
        $service = $args[0]
        Show-Logs $service
    }
    "status" { Show-Status }
    "clean" { Clean-Environment }
    "setup" { Setup-Environment }
    "backup" { Backup-Database }
    "help" { Show-Help }
    default {
        Write-ColorOutput "❌ Comando desconhecido: $Command" $Red
        Show-Help
    }
}
