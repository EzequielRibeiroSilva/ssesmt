# Script para testar a configuração Docker do SSESMT
# Verifica se todos os serviços estão funcionando corretamente

Write-Host "🧪 SSESMT - Teste de Configuração Docker" -ForegroundColor Blue
Write-Host "=========================================" -ForegroundColor Blue
Write-Host ""

# Função para testar URL
function Test-Url {
    param([string]$Url, [string]$Name)
    
    try {
        $response = Invoke-WebRequest -Uri $Url -TimeoutSec 10 -UseBasicParsing
        if ($response.StatusCode -eq 200) {
            Write-Host "✅ $Name está funcionando" -ForegroundColor Green
            return $true
        } else {
            Write-Host "❌ $Name retornou status $($response.StatusCode)" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host "❌ $Name não está acessível: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# Verificar se Docker está rodando
Write-Host "🔍 Verificando Docker..." -ForegroundColor Yellow
try {
    docker info | Out-Null
    Write-Host "✅ Docker está rodando" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker não está rodando!" -ForegroundColor Red
    Write-Host "Inicie o Docker Desktop e tente novamente." -ForegroundColor Yellow
    exit 1
}

# Verificar containers
Write-Host ""
Write-Host "🔍 Verificando containers..." -ForegroundColor Yellow
$containers = docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
Write-Host $containers

# Verificar se há containers do SSESMT rodando
$ssesmtContainers = docker ps --filter "name=ssesmt" --format "{{.Names}}"
if (-not $ssesmtContainers) {
    Write-Host ""
    Write-Host "⚠️  Nenhum container SSESMT encontrado rodando!" -ForegroundColor Yellow
    Write-Host "Execute: .\docker-manager.ps1 start ou .\docker-manager.ps1 dev" -ForegroundColor Cyan
    exit 0
}

Write-Host ""
Write-Host "🔍 Testando conectividade dos serviços..." -ForegroundColor Yellow

# Aguardar um pouco para os serviços iniciarem
Start-Sleep -Seconds 5

# Testar Backend
$backendOk = Test-Url "http://localhost:5002/api/auth/health" "Backend (API Health Check)"

# Testar Frontend (verificar se há containers de frontend)
$frontendOk = $false
if ($ssesmtContainers -match "frontend") {
    # Verificar se é desenvolvimento ou produção
    if ($ssesmtContainers -match "dev") {
        $frontendOk = Test-Url "http://localhost:5173" "Frontend (Desenvolvimento)"
    } else {
        $frontendOk = Test-Url "http://localhost:3000" "Frontend (Produção)"
    }
}

# Testar Redis (se estiver rodando)
$redisOk = $false
if ($ssesmtContainers -match "redis") {
    try {
        $redisTest = docker exec ssesmt-redis-dev redis-cli ping 2>$null
        if ($redisTest -eq "PONG") {
            Write-Host "✅ Redis está funcionando" -ForegroundColor Green
            $redisOk = $true
        } else {
            Write-Host "❌ Redis não está respondendo" -ForegroundColor Red
        }
    } catch {
        try {
            $redisTest = docker exec ssesmt-redis redis-cli ping 2>$null
            if ($redisTest -eq "PONG") {
                Write-Host "✅ Redis está funcionando" -ForegroundColor Green
                $redisOk = $true
            } else {
                Write-Host "❌ Redis não está respondendo" -ForegroundColor Red
            }
        } catch {
            Write-Host "❌ Erro ao testar Redis: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
}

# Resumo dos testes
Write-Host ""
Write-Host "📊 Resumo dos Testes:" -ForegroundColor Blue
Write-Host "=====================" -ForegroundColor Blue

if ($backendOk) {
    Write-Host "✅ Backend: OK" -ForegroundColor Green
} else {
    Write-Host "❌ Backend: FALHA" -ForegroundColor Red
}

if ($frontendOk) {
    Write-Host "✅ Frontend: OK" -ForegroundColor Green
} else {
    Write-Host "❌ Frontend: FALHA" -ForegroundColor Red
}

if ($redisOk) {
    Write-Host "✅ Redis: OK" -ForegroundColor Green
} elseif ($ssesmtContainers -match "redis") {
    Write-Host "❌ Redis: FALHA" -ForegroundColor Red
} else {
    Write-Host "⚪ Redis: NÃO CONFIGURADO" -ForegroundColor Gray
}

# Verificar logs se houver problemas
if (-not $backendOk -or -not $frontendOk) {
    Write-Host ""
    Write-Host "🔍 Verificando logs para diagnóstico..." -ForegroundColor Yellow
    Write-Host ""
    
    if (-not $backendOk) {
        Write-Host "📋 Últimas linhas do log do backend:" -ForegroundColor Yellow
        docker logs --tail 10 ssesmt-backend 2>$null
        docker logs --tail 10 ssesmt-backend-dev 2>$null
    }
    
    if (-not $frontendOk) {
        Write-Host ""
        Write-Host "📋 Últimas linhas do log do frontend:" -ForegroundColor Yellow
        docker logs --tail 10 ssesmt-frontend 2>$null
        docker logs --tail 10 ssesmt-frontend-dev 2>$null
    }
}

# Resultado final
Write-Host ""
if ($backendOk -and $frontendOk) {
    Write-Host "🎉 Todos os serviços estão funcionando corretamente!" -ForegroundColor Green
    Write-Host ""
    Write-Host "🌐 Acesse a aplicação:" -ForegroundColor Cyan
    if ($ssesmtContainers -match "dev") {
        Write-Host "   Frontend: http://localhost:5173" -ForegroundColor White
    } else {
        Write-Host "   Frontend: http://localhost:3000" -ForegroundColor White
    }
    Write-Host "   Backend:  http://localhost:5002" -ForegroundColor White
} else {
    Write-Host "⚠️  Alguns serviços apresentaram problemas!" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "💡 Sugestões:" -ForegroundColor Cyan
    Write-Host "   1. Verifique os logs: .\docker-manager.ps1 logs" -ForegroundColor White
    Write-Host "   2. Reinicie os serviços: .\docker-manager.ps1 restart" -ForegroundColor White
    Write-Host "   3. Rebuild se necessário: .\docker-manager.ps1 rebuild" -ForegroundColor White
}

Write-Host ""
