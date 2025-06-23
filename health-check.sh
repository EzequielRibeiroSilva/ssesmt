#!/bin/bash

# ===========================================
# HEALTH CHECK - SSESMT PRODUÇÃO
# Verificação completa do sistema
# ===========================================

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
log_success() { echo -e "${GREEN}✅ $1${NC}"; }
log_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
log_error() { echo -e "${RED}❌ $1${NC}"; }

echo "🏥 HEALTH CHECK - SISTEMA SSESMT"
echo "================================"
echo "Data: $(date)"
echo ""

# VERIFICAR SERVIÇOS ESSENCIAIS
log_info "VERIFICANDO SERVIÇOS..."

# PostgreSQL
if sudo systemctl is-active --quiet postgresql; then
    log_success "PostgreSQL: Ativo"
    
    # Testar conexão
    if sudo -u postgres psql -d ssesmt_db -c "SELECT 1;" &>/dev/null; then
        log_success "Conexão com banco: OK"
    else
        log_error "Conexão com banco: Falha"
    fi
else
    log_error "PostgreSQL: Inativo"
fi

# NGINX
if sudo systemctl is-active --quiet nginx; then
    log_success "NGINX: Ativo"
    
    # Testar configuração
    if sudo nginx -t &>/dev/null; then
        log_success "Configuração NGINX: Válida"
    else
        log_error "Configuração NGINX: Inválida"
    fi
else
    log_error "NGINX: Inativo"
fi

# PM2 e Backend
if command -v pm2 &>/dev/null; then
    if pm2 list | grep -q "ssesmt-backend"; then
        STATUS=$(pm2 jlist 2>/dev/null | grep -o '"status":"[^"]*"' | head -1 | cut -d'"' -f4)
        if [ "$STATUS" = "online" ]; then
            log_success "Backend (PM2): Online"
        else
            log_error "Backend (PM2): $STATUS"
        fi
    else
        log_error "Backend: Não encontrado no PM2"
    fi
else
    log_error "PM2: Não instalado"
fi

echo ""

# VERIFICAR CONECTIVIDADE
log_info "TESTANDO CONECTIVIDADE..."

# Backend API
if curl -s --max-time 5 http://localhost:3000/api/health &>/dev/null; then
    log_success "Backend API: Respondendo"
else
    log_error "Backend API: Não responde"
fi

# Frontend via NGINX
if curl -s --max-time 5 http://localhost/ &>/dev/null; then
    log_success "Frontend: Acessível"
else
    log_error "Frontend: Inacessível"
fi

# Teste de DNS (se domínio configurado)
DOMAIN="app.ssesmt.com.br"
if dig +short $DOMAIN &>/dev/null; then
    log_success "DNS: Resolvendo"
else
    log_warning "DNS: Problema ou domínio não configurado"
fi

echo ""

# VERIFICAR RECURSOS DO SISTEMA
log_info "VERIFICANDO RECURSOS..."

# CPU
CPU_USAGE=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | awk -F'%' '{print $1}' | tr -d ' ')
if (( $(echo "$CPU_USAGE > 80" | bc -l 2>/dev/null || echo 0) )); then
    log_warning "CPU: ${CPU_USAGE}% (Alta)"
else
    log_success "CPU: ${CPU_USAGE}%"
fi

# Memória
MEM_USAGE=$(free | grep Mem | awk '{printf("%.1f", $3/$2 * 100.0)}')
if (( $(echo "$MEM_USAGE > 80" | bc -l 2>/dev/null || echo 0) )); then
    log_warning "Memória: ${MEM_USAGE}% (Alta)"
else
    log_success "Memória: ${MEM_USAGE}%"
fi

# Disco
DISK_USAGE=$(df -h / | awk 'NR==2{print $5}' | sed 's/%//')
if [ "$DISK_USAGE" -gt 80 ]; then
    log_warning "Disco: ${DISK_USAGE}% (Cheio)"
else
    log_success "Disco: ${DISK_USAGE}%"
fi

echo ""

# VERIFICAR LOGS DE ERRO
log_info "VERIFICANDO LOGS..."

# Erros recentes no NGINX
NGINX_ERRORS=$(sudo tail -100 /var/log/nginx/ssesmt_error.log 2>/dev/null | grep -c "$(date +%Y/%m/%d)" || echo "0")
if [ "$NGINX_ERRORS" -gt 10 ]; then
    log_warning "NGINX: $NGINX_ERRORS erros hoje"
else
    log_success "NGINX: $NGINX_ERRORS erros hoje"
fi

# Erros no PM2
if command -v pm2 &>/dev/null; then
    PM2_ERRORS=$(pm2 logs ssesmt-backend --lines 50 --nostream 2>/dev/null | grep -c "ERROR" || echo "0")
    if [ "$PM2_ERRORS" -gt 5 ]; then
        log_warning "Backend: $PM2_ERRORS erros recentes"
    else
        log_success "Backend: $PM2_ERRORS erros recentes"
    fi
fi

echo ""

# VERIFICAR CERTIFICADO SSL
if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    log_info "VERIFICANDO SSL..."
    
    CERT_EXPIRY=$(sudo openssl x509 -enddate -noout -in /etc/letsencrypt/live/$DOMAIN/fullchain.pem 2>/dev/null | cut -d= -f2)
    if [ -n "$CERT_EXPIRY" ]; then
        CERT_EXPIRY_EPOCH=$(date -d "$CERT_EXPIRY" +%s 2>/dev/null)
        CURRENT_EPOCH=$(date +%s)
        DAYS_UNTIL_EXPIRY=$(( (CERT_EXPIRY_EPOCH - CURRENT_EPOCH) / 86400 ))
        
        if [ "$DAYS_UNTIL_EXPIRY" -lt 30 ]; then
            log_warning "SSL: Expira em $DAYS_UNTIL_EXPIRY dias"
        else
            log_success "SSL: Válido por $DAYS_UNTIL_EXPIRY dias"
        fi
    else
        log_warning "SSL: Não foi possível verificar"
    fi
else
    log_warning "SSL: Certificado não encontrado"
fi

echo ""

# VERIFICAR PROCESSOS
log_info "PROCESSOS ATIVOS..."
echo "Node.js: $(pgrep -c node || echo 0) processos"
echo "NGINX: $(pgrep -c nginx || echo 0) processos"
echo "PostgreSQL: $(pgrep -c postgres || echo 0) processos"

echo ""

# ESTATÍSTICAS RÁPIDAS
log_info "ESTATÍSTICAS..."
echo "Uptime: $(uptime -p)"
echo "Load Average: $(uptime | awk -F'load average:' '{print $2}')"
echo "Conexões ativas: $(ss -tuln | wc -l)"

echo ""

# COMANDOS ÚTEIS
log_info "COMANDOS ÚTEIS:"
echo "- Logs backend: pm2 logs ssesmt-backend"
echo "- Logs NGINX: sudo tail -f /var/log/nginx/ssesmt_error.log"
echo "- Status PM2: pm2 status"
echo "- Reiniciar backend: pm2 restart ssesmt-backend"
echo "- Reiniciar NGINX: sudo systemctl restart nginx"
echo "- Monitorar recursos: htop"

echo ""
echo "================================"
echo "Health check concluído: $(date)"
