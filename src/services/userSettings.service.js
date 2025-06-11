import api from './api';

const userSettingsService = {
  /**
   * Obter configurações do usuário
   */
  getUserSettings: async () => {
    try {
      const response = await api.get('/user-settings');
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar configurações do usuário:', error);
      throw error;
    }
  },

  /**
   * Atualizar configurações do usuário
   */
  updateUserSettings: async (settings) => {
    try {
      const response = await api.put('/user-settings', settings);
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar configurações do usuário:', error);
      throw error;
    }
  },

  /**
   * Atualizar configurações específicas de analytics
   */
  updateAnalyticsSettings: async (analyticsSettings) => {
    try {
      const response = await api.put('/user-settings/analytics', analyticsSettings);
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar configurações de analytics:', error);
      throw error;
    }
  },

  /**
   * Resetar configurações para padrão
   */
  resetUserSettings: async () => {
    try {
      const response = await api.post('/user-settings/reset');
      return response.data;
    } catch (error) {
      console.error('Erro ao resetar configurações:', error);
      throw error;
    }
  },

  /**
   * Exportar configurações do usuário
   */
  exportUserSettings: async () => {
    try {
      const response = await api.get('/user-settings/export', {
        responseType: 'blob'
      });
      
      // Criar download do arquivo
      const blob = new Blob([response.data], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'configuracoes_usuario.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      return { success: true };
    } catch (error) {
      console.error('Erro ao exportar configurações:', error);
      throw error;
    }
  },

  /**
   * Carregar configurações com fallback para localStorage
   */
  loadSettingsWithFallback: async (settingsKey = 'analytics_advanced_settings') => {
    try {
      // Tentar carregar do backend primeiro
      const response = await userSettingsService.getUserSettings();
      
      if (response.success && response.data) {
        const settings = response.data;
        
        // Mapear configurações baseado na chave solicitada
        switch (settingsKey) {
          case 'analytics_advanced_settings':
            return settings.analyticsSettings || {};
          case 'dashboard_settings':
            return settings.dashboardSettings || {};
          case 'notification_settings':
            return settings.notificationSettings || {};
          case 'ui_settings':
            return settings.uiSettings || {};
          default:
            return settings;
        }
      }
    } catch (error) {
      console.warn('Erro ao carregar configurações do backend, usando localStorage:', error);
    }

    // Fallback para localStorage se backend falhar
    try {
      const savedSettings = localStorage.getItem(settingsKey);
      return savedSettings ? JSON.parse(savedSettings) : {};
    } catch (error) {
      console.error('Erro ao carregar configurações do localStorage:', error);
      return {};
    }
  },

  /**
   * Salvar configurações no backend e localStorage como backup
   */
  saveSettingsWithBackup: async (settings, settingsKey = 'analytics_advanced_settings') => {
    try {
      // Salvar no localStorage como backup imediato
      localStorage.setItem(settingsKey, JSON.stringify(settings));

      // Preparar dados para o backend baseado na chave
      const backendData = {};
      switch (settingsKey) {
        case 'analytics_advanced_settings':
          backendData.analyticsSettings = settings;
          break;
        case 'dashboard_settings':
          backendData.dashboardSettings = settings;
          break;
        case 'notification_settings':
          backendData.notificationSettings = settings;
          break;
        case 'ui_settings':
          backendData.uiSettings = settings;
          break;
        default:
          Object.assign(backendData, settings);
      }

      // Tentar salvar no backend
      const response = await userSettingsService.updateUserSettings(backendData);
      
      if (response.success) {
        console.log('✅ Configurações salvas no backend com sucesso');
        return response;
      }
    } catch (error) {
      console.warn('⚠️ Erro ao salvar no backend, mantendo apenas localStorage:', error);
      // Não falha se o backend não estiver disponível
      return { success: true, source: 'localStorage' };
    }
  },

  /**
   * Sincronizar configurações entre localStorage e backend
   */
  syncSettings: async () => {
    try {
      console.log('🔄 Sincronizando configurações...');
      
      // Carregar configurações do backend
      const backendResponse = await userSettingsService.getUserSettings();
      
      if (backendResponse.success && backendResponse.data) {
        const backendSettings = backendResponse.data;
        
        // Atualizar localStorage com dados do backend
        if (backendSettings.analyticsSettings) {
          localStorage.setItem('analytics_advanced_settings', JSON.stringify(backendSettings.analyticsSettings));
        }
        if (backendSettings.dashboardSettings) {
          localStorage.setItem('dashboard_settings', JSON.stringify(backendSettings.dashboardSettings));
        }
        if (backendSettings.notificationSettings) {
          localStorage.setItem('notification_settings', JSON.stringify(backendSettings.notificationSettings));
        }
        if (backendSettings.uiSettings) {
          localStorage.setItem('ui_settings', JSON.stringify(backendSettings.uiSettings));
        }
        
        console.log('✅ Configurações sincronizadas com sucesso');
        return backendSettings;
      }
    } catch (error) {
      console.warn('⚠️ Erro na sincronização, mantendo configurações locais:', error);
      return null;
    }
  }
};

export default userSettingsService;
