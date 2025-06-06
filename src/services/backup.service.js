import api from './api';

class BackupService {
  // Verificar saúde do sistema de backup
  async getBackupHealth() {
    try {
      const response = await api.get('/backup/health');
      return response.data;
    } catch (error) {
      console.error('Erro ao verificar saúde do backup:', error);
      throw error;
    }
  }

  // Obter status do serviço de backup
  async getBackupStatus() {
    try {
      const response = await api.get('/backup/status');
      return response.data;
    } catch (error) {
      console.error('Erro ao obter status do backup:', error);
      throw error;
    }
  }

  // Listar backups disponíveis
  async listBackups() {
    try {
      const response = await api.get('/backup/list');
      return response.data;
    } catch (error) {
      console.error('Erro ao listar backups:', error);
      throw error;
    }
  }

  // Criar backup manual
  async createBackup(reason = 'manual') {
    try {
      const response = await api.post('/backup/create', { reason });
      return response.data;
    } catch (error) {
      console.error('Erro ao criar backup:', error);
      throw error;
    }
  }

  // Verificar integridade de um backup
  async verifyBackup(backupId) {
    try {
      const response = await api.post(`/backup/verify/${backupId}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao verificar backup:', error);
      throw error;
    }
  }

  // Recuperar sistema de um backup
  async recoverFromBackup(backupId, options = {}) {
    try {
      const response = await api.post(`/backup/recover/${backupId}`, options);
      return response.data;
    } catch (error) {
      console.error('Erro na recuperação:', error);
      throw error;
    }
  }

  // Recuperação seletiva
  async selectiveRecover(backupId, tables) {
    try {
      const response = await api.post(`/backup/recover-selective/${backupId}`, { tables });
      return response.data;
    } catch (error) {
      console.error('Erro na recuperação seletiva:', error);
      throw error;
    }
  }

  // Iniciar serviço de backup automático
  async startBackupService() {
    try {
      const response = await api.post('/backup/service/start');
      return response.data;
    } catch (error) {
      console.error('Erro ao iniciar serviço de backup:', error);
      throw error;
    }
  }

  // Parar serviço de backup automático
  async stopBackupService() {
    try {
      const response = await api.post('/backup/service/stop');
      return response.data;
    } catch (error) {
      console.error('Erro ao parar serviço de backup:', error);
      throw error;
    }
  }

  // Configurar agendamento
  async setBackupSchedule(cronExpression) {
    try {
      const response = await api.post('/backup/service/schedule', { cronExpression });
      return response.data;
    } catch (error) {
      console.error('Erro ao configurar agendamento:', error);
      throw error;
    }
  }

  // Obter logs recentes
  async getBackupLogs(lines = 100) {
    try {
      const response = await api.get(`/backup/logs?lines=${lines}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao obter logs:', error);
      throw error;
    }
  }

  // Backup antes de operação crítica
  async criticalOperationBackup(operation, context = {}) {
    try {
      const response = await api.post('/backup/critical-operation', { operation, context });
      return response.data;
    } catch (error) {
      console.error('Erro no backup pré-operação:', error);
      throw error;
    }
  }

  // Utilitários para formatação
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatAge(timestamp) {
    const now = new Date();
    const backupDate = new Date(timestamp);
    const diffMs = now - backupDate;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays} dia${diffDays > 1 ? 's' : ''} atrás`;
    } else if (diffHours > 0) {
      return `${diffHours} hora${diffHours > 1 ? 's' : ''} atrás`;
    } else {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''} atrás`;
    }
  }

  getHealthStatusColor(status) {
    switch (status) {
      case 'healthy':
        return 'text-green-600';
      case 'warning':
        return 'text-yellow-600';
      case 'critical':
        return 'text-red-600';
      case 'error':
        return 'text-red-800';
      default:
        return 'text-gray-600';
    }
  }

  getHealthStatusIcon(status) {
    switch (status) {
      case 'healthy':
        return '✅';
      case 'warning':
        return '⚠️';
      case 'critical':
        return '🚨';
      case 'error':
        return '❌';
      default:
        return '❓';
    }
  }

  getHealthStatusText(status) {
    switch (status) {
      case 'healthy':
        return 'Saudável';
      case 'warning':
        return 'Atenção';
      case 'critical':
        return 'Crítico';
      case 'error':
        return 'Erro';
      default:
        return 'Desconhecido';
    }
  }
}

export default new BackupService();
