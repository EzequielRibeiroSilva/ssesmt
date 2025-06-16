#!/bin/bash

# ============================================================================
# SSESMT Health Monitor - Sistema de Monitoramento e Recuperação Automática
# ============================================================================
# 
# Este script monitora continuamente a saúde do sistema e executa recuperação
# automática quando problemas são detectados, garantindo alta disponibilidade
#
# Funcionalidades:
# - Monitoramento contínuo de processos e portas
# - Detecção de processos órfãos e vazamentos de memória
# - Recuperação automática de falhas
# - Alertas por email/webhook (configurável)
# - Logs estruturados para análise
# - Métricas de performance
#
# Uso:
#   ./health-monitor.sh start     - Inicia monitoramento em background
#   ./health-monitor.sh stop      - Para o monitoramento
#   ./health-monitor.sh status    - Status do monitor
#   ./health-monitor.sh check     - Executa verificação única
#   ./health-monitor.sh report    - Gera relatório de saúde
# ============================================================================

set -euo pipefail

# Configurações
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly PROCESS_MANAGER="$SCRIPT_DIR/process-manager.sh"

# Arquivos de configuração
readonly MONITOR_PID_FILE="$PROJECT_ROOT/pids/health-monitor.pid"
readonly MONITOR_LOG="$PROJECT_ROOT/logs/health-monitor.log"
readonly METRICS_LOG="$PROJECT_ROOT/logs/metrics.log"
readonly ALERTS_LOG="$PROJECT_ROOT/logs/alerts.log"

# Configurações de monitoramento
readonly CHECK_INTERVAL=30  # segundos entre verificações
readonly MAX_RECOVERY_ATTEMPTS=3
readonly MEMORY_THRESHOLD_MB=500
readonly CPU_THRESHOLD_PERCENT=80
readonly RESPONSE_TIME_THRESHOLD_MS=5000

# Configurações de alertas
readonly ALERT_EMAIL="${ALERT_EMAIL:-}"
readonly ALERT_WEBHOOK="${ALERT_WEBHOOK:-}"
readonly ALERT_COOLDOWN=300  # 5 minutos entre alertas do mesmo tipo

# Cores
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly NC='\033[0m'

# Contadores globais (compatibilidade macOS)
# Usar arquivos temporários em vez de arrays associativos
readonly TEMP_DIR="/tmp/ssesmt_monitor_$$"
mkdir -p "$TEMP_DIR"

# Funções de logging
log_monitor() {
    local level="$1"
    shift
    local message="$*"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[$timestamp] [$level] $message" >> "$MONITOR_LOG"
    
    # Log crítico também no console se rodando em foreground
    if [[ "$level" == "CRITICAL" ]] && [[ -t 1 ]]; then
        echo -e "${RED}[$timestamp] [CRITICAL] $message${NC}" >&2
    fi
}

log_metric() {
    local metric="$1"
    local value="$2"
    local unit="${3:-}"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[$timestamp] $metric=$value$unit" >> "$METRICS_LOG"
}

log_alert() {
    local alert_type="$1"
    local message="$2"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[$timestamp] [$alert_type] $message" >> "$ALERTS_LOG"
    log_monitor "ALERT" "$alert_type: $message"
}

# Função para verificar se o monitor já está rodando
is_monitor_running() {
    if [[ -f "$MONITOR_PID_FILE" ]]; then
        local pid
        pid=$(cat "$MONITOR_PID_FILE")
        if kill -0 "$pid" 2>/dev/null; then
            return 0
        else
            rm -f "$MONITOR_PID_FILE"
            return 1
        fi
    fi
    return 1
}

# Função para enviar alertas
send_alert() {
    local alert_type="$1"
    local message="$2"
    local current_time=$(date +%s)
    
    # Verificar cooldown
    local last_alert_file="$TEMP_DIR/last_alert_$alert_type"
    local last_alert=0
    if [[ -f "$last_alert_file" ]]; then
        last_alert=$(cat "$last_alert_file")
    fi

    if [[ $((current_time - last_alert)) -lt $ALERT_COOLDOWN ]]; then
        return 0  # Ainda em cooldown
    fi

    echo "$current_time" > "$last_alert_file"
    log_alert "$alert_type" "$message"
    
    # Enviar email se configurado
    if [[ -n "$ALERT_EMAIL" ]]; then
        echo "SSESMT Alert [$alert_type]: $message" | mail -s "SSESMT System Alert" "$ALERT_EMAIL" 2>/dev/null || true
    fi
    
    # Enviar webhook se configurado
    if [[ -n "$ALERT_WEBHOOK" ]]; then
        curl -s -X POST "$ALERT_WEBHOOK" \
            -H "Content-Type: application/json" \
            -d "{\"type\":\"$alert_type\",\"message\":\"$message\",\"timestamp\":\"$(date -Iseconds)\"}" \
            2>/dev/null || true
    fi
}

# Função para verificar saúde dos processos
check_process_health() {
    local issues=0
    
    # Verificar se process-manager existe
    if [[ ! -f "$PROCESS_MANAGER" ]]; then
        log_monitor "ERROR" "Process manager não encontrado: $PROCESS_MANAGER"
        return 1
    fi
    
    # Executar healthcheck do process manager
    if ! "$PROCESS_MANAGER" health >/dev/null 2>&1; then
        log_monitor "WARNING" "Healthcheck do process manager falhou"
        ((issues++))
        
        # Tentar recuperação automática
        local recovery_key="process_health"
        local recovery_file="$TEMP_DIR/recovery_$recovery_key"
        local attempts=0
        if [[ -f "$recovery_file" ]]; then
            attempts=$(cat "$recovery_file")
        fi

        if [[ $attempts -lt $MAX_RECOVERY_ATTEMPTS ]]; then
            log_monitor "INFO" "Tentando recuperação automática (tentativa $((attempts + 1))/$MAX_RECOVERY_ATTEMPTS)"
            echo "$((attempts + 1))" > "$recovery_file"
            
            if "$PROCESS_MANAGER" restart >/dev/null 2>&1; then
                log_monitor "SUCCESS" "Recuperação automática bem-sucedida"
                send_alert "RECOVERY" "Sistema recuperado automaticamente após falha de healthcheck"
                rm -f "$recovery_file"
            else
                log_monitor "ERROR" "Falha na recuperação automática"
                send_alert "CRITICAL" "Falha na recuperação automática do sistema (tentativa $((attempts + 1))/$MAX_RECOVERY_ATTEMPTS)"
            fi
        else
            log_monitor "CRITICAL" "Máximo de tentativas de recuperação atingido"
            send_alert "CRITICAL" "Sistema em falha crítica - intervenção manual necessária"
        fi
    else
        # Reset contador de tentativas em caso de sucesso
        rm -f "$TEMP_DIR/recovery_process_health"
    fi
    
    return $issues
}

# Função para verificar uso de recursos
check_resource_usage() {
    local backend_pid_file="$PROJECT_ROOT/pids/backend.pid"
    local frontend_pid_file="$PROJECT_ROOT/pids/frontend.pid"
    
    # Verificar backend
    if [[ -f "$backend_pid_file" ]]; then
        local backend_pid
        backend_pid=$(cat "$backend_pid_file")
        
        if kill -0 "$backend_pid" 2>/dev/null; then
            # Obter métricas do processo
            local ps_output
            ps_output=$(ps -p "$backend_pid" -o pid,pcpu,pmem,rss,vsz 2>/dev/null || echo "")
            
            if [[ -n "$ps_output" ]]; then
                local cpu_usage memory_usage rss_kb
                read -r _ cpu_usage memory_usage rss_kb _ <<< "$(echo "$ps_output" | tail -1)"
                
                local memory_mb=$((rss_kb / 1024))
                
                # Log métricas
                log_metric "backend.cpu" "$cpu_usage" "%"
                log_metric "backend.memory" "$memory_mb" "MB"
                
                # Verificar thresholds
                if (( $(echo "$cpu_usage > $CPU_THRESHOLD_PERCENT" | bc -l) )); then
                    send_alert "HIGH_CPU" "Backend usando ${cpu_usage}% de CPU (threshold: ${CPU_THRESHOLD_PERCENT}%)"
                fi
                
                if [[ $memory_mb -gt $MEMORY_THRESHOLD_MB ]]; then
                    send_alert "HIGH_MEMORY" "Backend usando ${memory_mb}MB de memória (threshold: ${MEMORY_THRESHOLD_MB}MB)"
                fi
            fi
        fi
    fi
    
    # Verificar frontend (similar ao backend)
    if [[ -f "$frontend_pid_file" ]]; then
        local frontend_pid
        frontend_pid=$(cat "$frontend_pid_file")
        
        if kill -0 "$frontend_pid" 2>/dev/null; then
            local ps_output
            ps_output=$(ps -p "$frontend_pid" -o pid,pcpu,pmem,rss,vsz 2>/dev/null || echo "")
            
            if [[ -n "$ps_output" ]]; then
                local cpu_usage memory_usage rss_kb
                read -r _ cpu_usage memory_usage rss_kb _ <<< "$(echo "$ps_output" | tail -1)"
                
                local memory_mb=$((rss_kb / 1024))
                
                log_metric "frontend.cpu" "$cpu_usage" "%"
                log_metric "frontend.memory" "$memory_mb" "MB"
                
                if (( $(echo "$cpu_usage > $CPU_THRESHOLD_PERCENT" | bc -l) )); then
                    send_alert "HIGH_CPU" "Frontend usando ${cpu_usage}% de CPU (threshold: ${CPU_THRESHOLD_PERCENT}%)"
                fi
                
                if [[ $memory_mb -gt $MEMORY_THRESHOLD_MB ]]; then
                    send_alert "HIGH_MEMORY" "Frontend usando ${memory_mb}MB de memória (threshold: ${MEMORY_THRESHOLD_MB}MB)"
                fi
            fi
        fi
    fi
}

# Função para verificar tempo de resposta
check_response_times() {
    local backend_url="http://localhost:5001"
    local frontend_url="http://localhost:5173"
    
    # Testar backend
    local backend_time
    backend_time=$(curl -o /dev/null -s -w "%{time_total}" "$backend_url" 2>/dev/null || echo "999")
    backend_time=$(echo "$backend_time * 1000" | bc | cut -d. -f1)  # Converter para ms
    
    log_metric "backend.response_time" "$backend_time" "ms"
    
    if [[ $backend_time -gt $RESPONSE_TIME_THRESHOLD_MS ]]; then
        send_alert "SLOW_RESPONSE" "Backend respondendo lentamente: ${backend_time}ms (threshold: ${RESPONSE_TIME_THRESHOLD_MS}ms)"
    fi
    
    # Testar frontend
    local frontend_time
    frontend_time=$(curl -o /dev/null -s -w "%{time_total}" "$frontend_url" 2>/dev/null || echo "999")
    frontend_time=$(echo "$frontend_time * 1000" | bc | cut -d. -f1)
    
    log_metric "frontend.response_time" "$frontend_time" "ms"
    
    if [[ $frontend_time -gt $RESPONSE_TIME_THRESHOLD_MS ]]; then
        send_alert "SLOW_RESPONSE" "Frontend respondendo lentamente: ${frontend_time}ms (threshold: ${RESPONSE_TIME_THRESHOLD_MS}ms)"
    fi
}

# Função para detectar processos órfãos
check_orphan_processes() {
    local orphan_count=0
    
    # Procurar processos Node.js que podem ser órfãos
    local node_processes
    node_processes=$(pgrep -f "node.*server\.js\|nodemon.*server\.js\|vite" 2>/dev/null || echo "")
    
    for pid in $node_processes; do
        # Verificar se o processo não está nos arquivos PID conhecidos
        local is_known=false
        
        if [[ -f "$PROJECT_ROOT/pids/backend.pid" ]]; then
            local backend_pid
            backend_pid=$(cat "$PROJECT_ROOT/pids/backend.pid")
            if [[ "$pid" == "$backend_pid" ]]; then
                is_known=true
            fi
        fi
        
        if [[ -f "$PROJECT_ROOT/pids/frontend.pid" ]]; then
            local frontend_pid
            frontend_pid=$(cat "$PROJECT_ROOT/pids/frontend.pid")
            if [[ "$pid" == "$frontend_pid" ]]; then
                is_known=true
            fi
        fi
        
        if [[ "$is_known" == false ]]; then
            local cmd
            cmd=$(ps -p "$pid" -o args= 2>/dev/null || echo "unknown")
            if [[ "$cmd" == *"ssesmt"* ]]; then
                log_monitor "WARNING" "Processo órfão detectado: $cmd (PID: $pid)"
                ((orphan_count++))
            fi
        fi
    done
    
    if [[ $orphan_count -gt 0 ]]; then
        send_alert "ORPHAN_PROCESSES" "Detectados $orphan_count processos órfãos relacionados ao SSESMT"
    fi
    
    log_metric "orphan_processes" "$orphan_count"
}

# Função principal de verificação
run_health_check() {
    log_monitor "INFO" "Executando verificação de saúde..."

    check_process_health
    check_resource_usage
    check_response_times
    check_orphan_processes

    log_monitor "INFO" "Verificação de saúde concluída"
}

# Função para loop de monitoramento
monitor_loop() {
    log_monitor "INFO" "Iniciando loop de monitoramento (intervalo: ${CHECK_INTERVAL}s)"

    while true; do
        run_health_check
        sleep "$CHECK_INTERVAL"
    done
}

# Função para iniciar monitoramento em background
start_monitor() {
    if is_monitor_running; then
        echo "Monitor já está rodando (PID: $(cat "$MONITOR_PID_FILE"))"
        return 0
    fi

    echo "Iniciando health monitor..."

    # Criar diretórios necessários
    mkdir -p "$(dirname "$MONITOR_PID_FILE")" "$(dirname "$MONITOR_LOG")"

    # Iniciar em background
    nohup bash "$0" _monitor_loop >/dev/null 2>&1 &
    local monitor_pid=$!

    echo "$monitor_pid" > "$MONITOR_PID_FILE"

    # Aguardar um pouco para verificar se iniciou corretamente
    sleep 2

    if is_monitor_running; then
        echo "✅ Health monitor iniciado com sucesso (PID: $monitor_pid)"
        echo "📄 Logs: $MONITOR_LOG"
        return 0
    else
        echo "❌ Falha ao iniciar health monitor"
        return 1
    fi
}

# Função para parar monitoramento
stop_monitor() {
    if ! is_monitor_running; then
        echo "Monitor não está rodando"
        return 0
    fi

    local pid
    pid=$(cat "$MONITOR_PID_FILE")

    echo "Parando health monitor (PID: $pid)..."

    if kill -TERM "$pid" 2>/dev/null; then
        # Aguardar término gracioso
        local count=0
        while [[ $count -lt 10 ]] && kill -0 "$pid" 2>/dev/null; do
            sleep 1
            ((count++))
        done

        if kill -0 "$pid" 2>/dev/null; then
            echo "Forçando parada do monitor..."
            kill -KILL "$pid" 2>/dev/null || true
        fi
    fi

    rm -f "$MONITOR_PID_FILE"
    echo "✅ Health monitor parado"
}

# Função para mostrar status do monitor
show_monitor_status() {
    echo "═══════════════════════════════════════════════════════════"
    echo "                HEALTH MONITOR STATUS"
    echo "═══════════════════════════════════════════════════════════"
    echo

    if is_monitor_running; then
        local pid
        pid=$(cat "$MONITOR_PID_FILE")
        echo "Status: ✅ Rodando (PID: $pid)"

        # Mostrar informações do processo
        if ps -p "$pid" >/dev/null 2>&1; then
            local start_time cpu_usage memory_usage
            read -r start_time cpu_usage memory_usage <<< "$(ps -p "$pid" -o lstart=,pcpu=,pmem= 2>/dev/null | tr -s ' ')"
            echo "Iniciado: $start_time"
            echo "CPU: ${cpu_usage}%"
            echo "Memória: ${memory_usage}%"
        fi
    else
        echo "Status: ❌ Parado"
    fi

    echo
    echo "📁 ARQUIVOS:"
    echo "   PID File: $([ -f "$MONITOR_PID_FILE" ] && echo "✅ $MONITOR_PID_FILE" || echo "❌ Não existe")"
    echo "   Log File: $([ -f "$MONITOR_LOG" ] && echo "✅ $MONITOR_LOG ($(wc -l < "$MONITOR_LOG" 2>/dev/null || echo 0) linhas)" || echo "❌ Não existe")"
    echo "   Metrics:  $([ -f "$METRICS_LOG" ] && echo "✅ $METRICS_LOG ($(wc -l < "$METRICS_LOG" 2>/dev/null || echo 0) linhas)" || echo "❌ Não existe")"
    echo "   Alerts:   $([ -f "$ALERTS_LOG" ] && echo "✅ $ALERTS_LOG ($(wc -l < "$ALERTS_LOG" 2>/dev/null || echo 0) linhas)" || echo "❌ Não existe")"

    echo
    echo "⚙️  CONFIGURAÇÕES:"
    echo "   Intervalo de verificação: ${CHECK_INTERVAL}s"
    echo "   Threshold de CPU: ${CPU_THRESHOLD_PERCENT}%"
    echo "   Threshold de memória: ${MEMORY_THRESHOLD_MB}MB"
    echo "   Threshold de resposta: ${RESPONSE_TIME_THRESHOLD_MS}ms"
    echo "   Max tentativas de recuperação: $MAX_RECOVERY_ATTEMPTS"
    echo "   Cooldown de alertas: ${ALERT_COOLDOWN}s"

    if [[ -n "$ALERT_EMAIL" ]]; then
        echo "   Email de alertas: $ALERT_EMAIL"
    fi

    if [[ -n "$ALERT_WEBHOOK" ]]; then
        echo "   Webhook de alertas: $ALERT_WEBHOOK"
    fi

    echo
    echo "═══════════════════════════════════════════════════════════"
}

# Função para gerar relatório de saúde
generate_health_report() {
    echo "═══════════════════════════════════════════════════════════"
    echo "              RELATÓRIO DE SAÚDE DO SISTEMA"
    echo "═══════════════════════════════════════════════════════════"
    echo "Gerado em: $(date)"
    echo

    # Status atual do sistema
    echo "🔍 STATUS ATUAL:"
    if [[ -f "$PROCESS_MANAGER" ]]; then
        "$PROCESS_MANAGER" status 2>/dev/null || echo "Erro ao obter status"
    else
        echo "Process manager não encontrado"
    fi

    echo
    echo "📊 MÉTRICAS RECENTES (últimas 24h):"
    if [[ -f "$METRICS_LOG" ]]; then
        local since_time
        since_time=$(date -d "24 hours ago" '+%Y-%m-%d %H:%M:%S' 2>/dev/null || date -v-24H '+%Y-%m-%d %H:%M:%S' 2>/dev/null || echo "")

        if [[ -n "$since_time" ]]; then
            echo "Desde: $since_time"
            echo

            # CPU médio
            local avg_backend_cpu avg_frontend_cpu
            avg_backend_cpu=$(grep "backend.cpu=" "$METRICS_LOG" | grep -v "^#" | tail -100 | cut -d'=' -f2 | sed 's/%//' | awk '{sum+=$1; count++} END {if(count>0) printf "%.1f", sum/count; else print "N/A"}')
            avg_frontend_cpu=$(grep "frontend.cpu=" "$METRICS_LOG" | grep -v "^#" | tail -100 | cut -d'=' -f2 | sed 's/%//' | awk '{sum+=$1; count++} END {if(count>0) printf "%.1f", sum/count; else print "N/A"}')

            echo "CPU médio - Backend: ${avg_backend_cpu}%, Frontend: ${avg_frontend_cpu}%"

            # Memória média
            local avg_backend_mem avg_frontend_mem
            avg_backend_mem=$(grep "backend.memory=" "$METRICS_LOG" | grep -v "^#" | tail -100 | cut -d'=' -f2 | sed 's/MB//' | awk '{sum+=$1; count++} END {if(count>0) printf "%.0f", sum/count; else print "N/A"}')
            avg_frontend_mem=$(grep "frontend.memory=" "$METRICS_LOG" | grep -v "^#" | tail -100 | cut -d'=' -f2 | sed 's/MB//' | awk '{sum+=$1; count++} END {if(count>0) printf "%.0f", sum/count; else print "N/A"}')

            echo "Memória média - Backend: ${avg_backend_mem}MB, Frontend: ${avg_frontend_mem}MB"

            # Tempo de resposta médio
            local avg_backend_resp avg_frontend_resp
            avg_backend_resp=$(grep "backend.response_time=" "$METRICS_LOG" | grep -v "^#" | tail -100 | cut -d'=' -f2 | sed 's/ms//' | awk '{sum+=$1; count++} END {if(count>0) printf "%.0f", sum/count; else print "N/A"}')
            avg_frontend_resp=$(grep "frontend.response_time=" "$METRICS_LOG" | grep -v "^#" | tail -100 | cut -d'=' -f2 | sed 's/ms//' | awk '{sum+=$1; count++} END {if(count>0) printf "%.0f", sum/count; else print "N/A"}')

            echo "Tempo de resposta médio - Backend: ${avg_backend_resp}ms, Frontend: ${avg_frontend_resp}ms"
        fi
    else
        echo "Nenhuma métrica disponível"
    fi

    echo
    echo "🚨 ALERTAS RECENTES (últimas 24h):"
    if [[ -f "$ALERTS_LOG" ]]; then
        local recent_alerts
        recent_alerts=$(tail -50 "$ALERTS_LOG" | head -10)
        if [[ -n "$recent_alerts" ]]; then
            echo "$recent_alerts"
        else
            echo "Nenhum alerta recente"
        fi
    else
        echo "Nenhum alerta registrado"
    fi

    echo
    echo "═══════════════════════════════════════════════════════════"
}

# Função principal
main() {
    local command="${1:-}"

    case "$command" in
        "start")
            start_monitor
            ;;
        "stop")
            stop_monitor
            ;;
        "status")
            show_monitor_status
            ;;
        "check")
            echo "Executando verificação única..."
            run_health_check
            echo "✅ Verificação concluída. Verifique os logs para detalhes."
            ;;
        "report")
            generate_health_report
            ;;
        "_monitor_loop")
            # Função interna para o loop de monitoramento
            monitor_loop
            ;;
        *)
            echo "Uso: $0 {start|stop|status|check|report}"
            echo
            echo "Comandos disponíveis:"
            echo "  start   - Inicia monitoramento em background"
            echo "  stop    - Para o monitoramento"
            echo "  status  - Mostra status do monitor"
            echo "  check   - Executa verificação única"
            echo "  report  - Gera relatório de saúde"
            exit 1
            ;;
    esac
}

# Executar função principal
main "$@"
