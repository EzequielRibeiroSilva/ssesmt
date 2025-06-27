# Script para alternar entre ambientes de desenvolvimento e producao
# Uso: .\switch-environment.ps1 [dev|prod]

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("dev", "prod")]
    [string]$Environment
)

# Cores para output
$Red = "Red"
$Green = "Green"
$Yellow = "Yellow"
$Blue = "Blue"
$Cyan = "Cyan"
$White = "White"

function Write-ColorOutput {
    param([string]$Message, [string]$Color)
    Write-Host $Message -ForegroundColor $Color
}

function Switch-To-Development {
    Write-ColorOutput "Alternando para ambiente de DESENVOLVIMENTO..." $Blue
    
    if (Test-Path ".env.backup") {
        Remove-Item ".env.backup" -Force
    }
    
    # Backup do .env atual
    if (Test-Path ".env") {
        Copy-Item ".env" ".env.backup"
        Write-ColorOutput "Backup do .env atual criado (.env.backup)" $Green
    }
    
    # Usar configuracoes de desenvolvimento
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-ColorOutput "Configuracoes de desenvolvimento aplicadas" $Green
    } else {
        Write-ColorOutput "Arquivo .env.example nao encontrado!" $Red
        return
    }
    
    Write-ColorOutput "" $White
    Write-ColorOutput "Configuracoes aplicadas:" $Yellow
    Write-ColorOutput "   NODE_ENV: development" $Cyan
    Write-ColorOutput "   Backend Port: 5002" $Cyan
    Write-ColorOutput "   Frontend Port: 5173" $Cyan
    Write-ColorOutput "   Hot Reload: Ativo" $Cyan
    Write-ColorOutput "   Database: PostgreSQL (container)" $Cyan
    Write-ColorOutput "" $White
    Write-ColorOutput "Para iniciar: .\iniciar-docker.ps1" $Green
}

function Switch-To-Production {
    Write-ColorOutput "Alternando para ambiente de PRODUCAO..." $Blue
    
    if (Test-Path ".env.backup") {
        Remove-Item ".env.backup" -Force
    }
    
    # Backup do .env atual
    if (Test-Path ".env") {
        Copy-Item ".env" ".env.backup"
        Write-ColorOutput "Backup do .env atual criado (.env.backup)" $Green
    }
    
    # Usar configuracoes de producao
    if (Test-Path ".env.production") {
        Copy-Item ".env.production" ".env"
        Write-ColorOutput "Configuracoes de producao aplicadas" $Green
    } else {
        Write-ColorOutput "Arquivo .env.production nao encontrado!" $Red
        return
    }
    
    Write-ColorOutput "" $White
    Write-ColorOutput "Configuracoes aplicadas:" $Yellow
    Write-ColorOutput "   NODE_ENV: production" $Cyan
    Write-ColorOutput "   Backend Port: 5002" $Cyan
    Write-ColorOutput "   Frontend Port: 3000" $Cyan
    Write-ColorOutput "   Hot Reload: Desativo" $Cyan
    Write-ColorOutput "   Database: PostgreSQL (container)" $Cyan
    Write-ColorOutput "" $White
    Write-ColorOutput "IMPORTANTE: Verifique as configuracoes no .env antes de iniciar!" $Yellow
    Write-ColorOutput "   JWT_SECRET deve ser uma chave segura" $Red
    Write-ColorOutput "   DB_PASSWORD deve ser uma senha forte" $Red
    Write-ColorOutput "   CORS_ORIGIN deve conter seus dominios" $Red
    Write-ColorOutput "" $White
    Write-ColorOutput "Para iniciar: .\iniciar-docker.ps1" $Green
}

function Show-Current-Environment {
    Write-ColorOutput "Ambiente atual:" $Blue

    if (Test-Path ".env") {
        $envContent = Get-Content ".env"
        $nodeEnv = ($envContent | Where-Object { $_ -match "^NODE_ENV=" }) -replace "NODE_ENV=", ""

        if ($nodeEnv -eq "development") {
            Write-ColorOutput "   Desenvolvimento" $Green
        } elseif ($nodeEnv -eq "production") {
            Write-ColorOutput "   Producao" $Yellow
        } else {
            Write-ColorOutput "   Indefinido" $Red
        }

        Write-ColorOutput "   NODE_ENV: $nodeEnv" $Cyan
    } else {
        Write-ColorOutput "Arquivo .env nao encontrado!" $Red
    }
}

# Mostrar ambiente atual
Show-Current-Environment
Write-ColorOutput "" $White

# Executar acao baseada no parametro
switch ($Environment) {
    "dev" {
        Switch-To-Development
    }
    "prod" {
        Switch-To-Production
    }
}

Write-ColorOutput "" $White
Write-ColorOutput "Troca de ambiente concluida!" $Green
