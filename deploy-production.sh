#!/bin/bash

# ==============================================
# SCRIPT DE DEPLOY PARA PRODUÇÃO - SSESMT
# ==============================================

set -e  # Parar em caso de erro

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configurações
VPS_IP="143.198.231.202"
VPS_USER="root"
VPS_PASSWORD="}w]WA]J';6LP'mx"
PROJECT_DIR="/var/www/ssesmt"
BACKUP_DIR="/var/backups/ssesmt"

# Função para log
log() {
    local level=$1
    local message=$2
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    case $level in
        "INFO")
            echo -e "${BLUE}[INFO]${NC} ${timestamp} - $message"
            ;;
        "SUCCESS")
            echo -e "${GREEN}[SUCCESS]${NC} ${timestamp} - $message"
            ;;
        "WARNING")
            echo -e "${YELLOW}[WARNING]${NC} ${timestamp} - $message"
            ;;
        "ERROR")
            echo -e "${RED}[ERROR]${NC} ${timestamp} - $message"
            ;;
        "STEP")
            echo -e "${BLUE}[STEP]${NC} ${timestamp} - $message"
            ;;
    esac
}

# Função para executar comandos na VPS
execute_remote() {
    local command=$1
    log "INFO" "Executando na VPS: $command"
    
    sshpass -p "$VPS_PASSWORD" ssh -o StrictHostKeyChecking=no "$VPS_USER@$VPS_IP" "$command"
}

# Função para copiar arquivos para VPS
copy_to_vps() {
    local local_path=$1
    local remote_path=$2
    log "INFO" "Copiando $local_path para VPS:$remote_path"
    
    sshpass -p "$VPS_PASSWORD" scp -o StrictHostKeyChecking=no -r "$local_path" "$VPS_USER@$VPS_IP:$remote_path"
}

# Verificar se sshpass está instalado
check_dependencies() {
    log "STEP" "Verificando dependências..."
    
    if ! command -v sshpass &> /dev/null; then
        log "ERROR" "sshpass não está instalado. Instale com: sudo apt-get install sshpass"
        exit 1
    fi
    
    log "SUCCESS" "Dependências verificadas"
}

# Conectar e verificar VPS
check_vps_connection() {
    log "STEP" "Verificando conexão com VPS..."
    
    if execute_remote "echo 'Conexão estabelecida'"; then
        log "SUCCESS" "Conexão com VPS estabelecida"
    else
        log "ERROR" "Falha ao conectar com VPS"
        exit 1
    fi
}

# Verificar e instalar Docker na VPS
setup_docker() {
    log "STEP" "Configurando Docker na VPS..."
    
    execute_remote "
        # Atualizar sistema
        apt-get update
        
        # Instalar Docker se não estiver instalado
        if ! command -v docker &> /dev/null; then
            echo 'Instalando Docker...'
            curl -fsSL https://get.docker.com -o get-docker.sh
            sh get-docker.sh
            systemctl enable docker
            systemctl start docker
        fi
        
        # Instalar Docker Compose se não estiver instalado
        if ! command -v docker-compose &> /dev/null; then
            echo 'Instalando Docker Compose...'
            curl -L \"https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-\$(uname -s)-\$(uname -m)\" -o /usr/local/bin/docker-compose
            chmod +x /usr/local/bin/docker-compose
        fi
        
        # Verificar instalação
        docker --version
        docker-compose --version
    "
    
    log "SUCCESS" "Docker configurado na VPS"
}

# Preparar diretório do projeto na VPS
prepare_project_directory() {
    log "STEP" "Preparando diretório do projeto na VPS..."
    
    execute_remote "
        # Criar diretórios necessários
        mkdir -p $PROJECT_DIR
        mkdir -p $BACKUP_DIR
        
        # Navegar para diretório do projeto
        cd $PROJECT_DIR
        
        # Se já existe, fazer backup
        if [ -d '.git' ]; then
            echo 'Fazendo backup da versão atual...'
            tar -czf $BACKUP_DIR/ssesmt-backup-\$(date +%Y%m%d_%H%M%S).tar.gz .
        fi
        
        # Clonar ou atualizar repositório
        if [ ! -d '.git' ]; then
            echo 'Clonando repositório...'
            git clone https://github.com/EzequielRibeiroSilva/ssesmt.git .
        else
            echo 'Atualizando repositório...'
            git fetch origin
            git reset --hard origin/main
        fi
    "
    
    log "SUCCESS" "Diretório do projeto preparado"
}

# Configurar ambiente de produção
setup_production_environment() {
    log "STEP" "Configurando ambiente de produção..."
    
    # Gerar chaves seguras
    JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')
    DB_PASSWORD=$(openssl rand -base64 16 | tr -d '\n' | tr -d '=+/')
    
    # Criar arquivo .env de produção
    cat > .env.temp << EOF
NODE_ENV=production
JWT_SECRET=$JWT_SECRET
DB_TYPE=postgres
DB_HOST=postgres
DB_PORT=5432
DB_NAME=ssesmt
DB_USER=ssesmt_user
DB_PASSWORD=$DB_PASSWORD
CORS_ORIGIN=http://$VPS_IP:3000,http://$VPS_IP,https://$VPS_IP
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=
EMAIL_PASS=
EMAIL_FROM=SSESMT Sistema <noreply@ssesmt.com>
BACKUP_EMAIL=
SENTRY_DSN=
REDIS_URL=redis://redis:6379
FRONTEND_URL=http://$VPS_IP:3000
NOMINATIM_BASE_URL=https://nominatim.openstreetmap.org
NOMINATIM_USER_AGENT=SSESMT/1.0 (Sistema de Segurança e Saúde no Trabalho)
GEOCODING_TIMEOUT=10000
GEOCODING_RATE_LIMIT=1000
EOF
    
    # Copiar arquivo .env para VPS
    copy_to_vps ".env.temp" "$PROJECT_DIR/.env"
    
    # Remover arquivo temporário
    rm .env.temp
    
    log "SUCCESS" "Ambiente de produção configurado"
    log "INFO" "JWT_SECRET gerado: ${JWT_SECRET:0:20}..."
    log "INFO" "DB_PASSWORD gerado: ${DB_PASSWORD:0:10}..."
}

# Deploy da aplicação
deploy_application() {
    log "STEP" "Fazendo deploy da aplicação..."
    
    execute_remote "
        cd $PROJECT_DIR
        
        # Parar containers existentes
        docker-compose down || true
        
        # Limpar imagens antigas (opcional)
        docker system prune -f
        
        # Build e start dos containers
        docker-compose build --no-cache
        docker-compose up -d
        
        # Aguardar containers iniciarem
        sleep 30
        
        # Verificar status dos containers
        docker-compose ps
    "
    
    log "SUCCESS" "Deploy da aplicação concluído"
}

# Verificar saúde da aplicação
check_application_health() {
    log "STEP" "Verificando saúde da aplicação..."
    
    execute_remote "
        cd $PROJECT_DIR
        
        # Verificar containers
        echo 'Status dos containers:'
        docker-compose ps
        
        # Verificar logs
        echo 'Últimos logs do backend:'
        docker-compose logs --tail=20 backend
        
        echo 'Últimos logs do frontend:'
        docker-compose logs --tail=20 frontend
        
        # Testar conectividade
        echo 'Testando conectividade...'
        curl -f http://localhost:3000 || echo 'Frontend não respondeu'
        curl -f http://localhost:5002/api/auth/health || echo 'Backend não respondeu'
    "
    
    log "SUCCESS" "Verificação de saúde concluída"
}

# Configurar firewall
setup_firewall() {
    log "STEP" "Configurando firewall..."
    
    execute_remote "
        # Configurar UFW
        ufw --force enable
        ufw default deny incoming
        ufw default allow outgoing
        ufw allow ssh
        ufw allow 80
        ufw allow 443
        ufw allow 3000
        ufw allow 5002
        ufw status
    "
    
    log "SUCCESS" "Firewall configurado"
}

# Função principal
main() {
    log "INFO" "Iniciando deploy de produção do SSESMT..."
    
    check_dependencies
    check_vps_connection
    setup_docker
    prepare_project_directory
    setup_production_environment
    deploy_application
    check_application_health
    setup_firewall
    
    log "SUCCESS" "Deploy de produção concluído com sucesso!"
    log "INFO" "Aplicação disponível em: http://$VPS_IP:3000"
    log "INFO" "API disponível em: http://$VPS_IP:5002"
}

# Executar função principal
main "$@"
