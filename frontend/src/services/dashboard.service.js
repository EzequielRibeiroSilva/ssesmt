import api from './api';

const dashboardService = {
  // Obter métricas gerais da dashboard
  getOverviewStats: async (unitId = null) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      
      const response = await api.get(`/dashboard/overview?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar estatísticas gerais:', error);
      throw error;
    }
  },

  // Obter estatísticas de conformidade
  getComplianceStats: async (unitId = null, period = 30) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      params.append('period', period);
      
      const response = await api.get(`/dashboard/compliance-stats?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar estatísticas de conformidade:', error);
      throw error;
    }
  },

  // Obter dados para gráficos de tendência
  getTrendData: async (unitId = null, period = 30) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      params.append('period', period);
      
      const response = await api.get(`/dashboard/trends?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar dados de tendência:', error);
      throw error;
    }
  },

  // Obter análise por setor
  getSectorAnalysis: async (unitId = null) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      
      const response = await api.get(`/dashboard/sector-analysis?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar análise por setor:', error);
      throw error;
    }
  },

  // Obter ranking de EPIs mais utilizados
  getEpiRanking: async (unitId = null, period = 30) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      params.append('period', period);
      
      const response = await api.get(`/dashboard/epi-ranking?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar ranking de EPIs:', error);
      throw error;
    }
  },

  // Obter eventos recentes de colaboradores
  getRecentEmployeeEvents: async (unitId = null, limit = 10) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      params.append('limit', limit);
      
      const response = await api.get(`/dashboard/employee-events?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar eventos de colaboradores:', error);
      throw error;
    }
  },

  // Obter alertas críticos
  getCriticalAlerts: async (unitId = null) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      
      const response = await api.get(`/dashboard/critical-alerts?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar alertas críticos:', error);
      throw error;
    }
  },

  // Obter próximos vencimentos
  getUpcomingExpirations: async (unitId = null, days = 30) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      params.append('days', days);
      
      const response = await api.get(`/dashboard/upcoming-expirations?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar próximos vencimentos:', error);
      throw error;
    }
  },

  // Obter KPIs (Key Performance Indicators)
  getKPIs: async (unitId = null, period = 30) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      params.append('period', period);
      
      const response = await api.get(`/dashboard/kpis?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar KPIs:', error);
      throw error;
    }
  },



  // Gerar relatório de conformidade
  generateComplianceReport: async (unitId = null, format = 'pdf', period = 30) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      params.append('format', format);
      params.append('period', period);

      const response = await api.get(`/reports/compliance?${params.toString()}`, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao gerar relatório de conformidade:', error);
      throw error;
    }
  },

  // Exportar lista de vencimentos
  exportExpirationsList: async (unitId = null, format = 'xlsx') => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      params.append('format', format);
      
      const response = await api.get(`/reports/expirations?${params.toString()}`, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao exportar lista de vencimentos:', error);
      throw error;
    }
  },

  // Obter dados consolidados da dashboard
  getDashboardData: async (unitId = null, period = 30) => {
    try {
      const [
        overview,
        compliance,
        trends,
        sectors,
        epiRanking,
        recentEvents,
        criticalAlerts,
        upcomingExpirations,
        kpis
      ] = await Promise.allSettled([
        dashboardService.getOverviewStats(unitId),
        dashboardService.getComplianceStats(unitId, period),
        dashboardService.getTrendData(unitId, period),
        dashboardService.getSectorAnalysis(unitId),
        dashboardService.getEpiRanking(unitId, period),
        dashboardService.getRecentEmployeeEvents(unitId, 10),
        dashboardService.getCriticalAlerts(unitId),
        dashboardService.getUpcomingExpirations(unitId, 30),
        dashboardService.getKPIs(unitId, period)
      ]);

      return {
        overview: overview.status === 'fulfilled' ? overview.value : null,
        compliance: compliance.status === 'fulfilled' ? compliance.value : null,
        trends: trends.status === 'fulfilled' ? trends.value : null,
        sectors: sectors.status === 'fulfilled' ? sectors.value : null,
        epiRanking: epiRanking.status === 'fulfilled' ? epiRanking.value : null,
        recentEvents: recentEvents.status === 'fulfilled' ? recentEvents.value : null,
        criticalAlerts: criticalAlerts.status === 'fulfilled' ? criticalAlerts.value : null,
        upcomingExpirations: upcomingExpirations.status === 'fulfilled' ? upcomingExpirations.value : null,
        kpis: kpis.status === 'fulfilled' ? kpis.value : null,
        errors: {
          overview: overview.status === 'rejected' ? overview.reason : null,
          compliance: compliance.status === 'rejected' ? compliance.reason : null,
          trends: trends.status === 'rejected' ? trends.reason : null,
          sectors: sectors.status === 'rejected' ? sectors.reason : null,
          epiRanking: epiRanking.status === 'rejected' ? epiRanking.reason : null,
          recentEvents: recentEvents.status === 'rejected' ? recentEvents.reason : null,
          criticalAlerts: criticalAlerts.status === 'rejected' ? criticalAlerts.reason : null,
          upcomingExpirations: upcomingExpirations.status === 'rejected' ? upcomingExpirations.reason : null,
          kpis: kpis.status === 'rejected' ? kpis.reason : null
        }
      };
    } catch (error) {
      console.error('Erro ao buscar dados consolidados da dashboard:', error);
      throw error;
    }
  },

  // NOVOS MÉTODOS PARA PÁGINAS ESPECIALIZADAS

  // Análise detalhada por setor
  getSectorsAnalysis: async (unitId) => {
    try {
      const response = await api.get('/dashboard/sectors-analysis', {
        params: { unitId }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar análise por setor:', error);
      throw error;
    }
  },

  // Analytics de confirmação digital
  getConfirmationsAnalytics: async (unitId, period = 30) => {
    try {
      const response = await api.get('/dashboard/confirmations-analytics', {
        params: { unitId, period }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar analytics de confirmação:', error);
      throw error;
    }
  },

  // Análise detalhada de funcionários
  getEmployeesAnalytics: async (unitId) => {
    try {
      const response = await api.get('/dashboard/employees-analytics', {
        params: { unitId }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar analytics de funcionários:', error);
      throw error;
    }
  },

  // Tendências e insights
  getTrendsInsights: async (unitId, period = 90) => {
    try {
      const response = await api.get('/dashboard/trends-insights', {
        params: { unitId, period }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar tendências e insights:', error);
      throw error;
    }
  },

  // Dados para relatórios
  getReportsData: async (unitId, startDate, endDate, reportType = 'general') => {
    try {
      const response = await api.get('/dashboard/reports-data', {
        params: { unitId, startDate, endDate, reportType }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar dados de relatórios:', error);
      throw error;
    }
  },

  // Configurações avançadas
  getAdvancedConfig: async (unitId) => {
    try {
      const response = await api.get('/dashboard/advanced-config', {
        params: { unitId }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar configurações avançadas:', error);
      throw error;
    }
  },

  // Novo endpoint consolidado para dashboard redesenhado
  getConsolidatedDashboard: async (unitId = null, period = 30) => {
    try {
      const params = new URLSearchParams();
      if (unitId) params.append('unitId', unitId);
      params.append('period', period);

      const response = await api.get(`/dashboard/consolidated?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar dashboard consolidado:', error);
      throw error;
    }
  }
};

export default dashboardService;
