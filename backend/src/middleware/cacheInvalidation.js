/**
 * Middleware para invalidação automática de cache quando dados são modificados
 */

const { dashboardCache } = require('../utils/cache');

/**
 * Invalidar cache do dashboard quando dados relacionados são modificados
 */
const invalidateDashboardCache = (req, res, next) => {
  // Armazenar método original de resposta
  const originalSend = res.send;
  const originalJson = res.json;

  // Interceptar resposta para invalidar cache em caso de sucesso
  const invalidateOnSuccess = function(data) {
    // Verificar se a operação foi bem-sucedida
    const isSuccess = res.statusCode >= 200 && res.statusCode < 300;
    
    if (isSuccess) {
      // Invalidar cache relacionado ao dashboard
      const userId = req.user?.id;
      const companyId = req.user?.CompanyId;
      
      if (userId) {
        // Invalidar cache específico do usuário
        const patterns = [
          'consolidated_dashboard',
          'overview_stats',
          'compliance_stats',
          'critical_alerts',
          'recent_events'
        ];

        patterns.forEach(pattern => {
          // Buscar e remover chaves que correspondem ao padrão
          for (const [key] of dashboardCache.cache.entries()) {
            if (key.includes(pattern) && key.includes(`userId:${userId}`)) {
              dashboardCache.delete(key);
            }
          }
        });

        console.log(`🗑️ [CACHE] Cache do dashboard invalidado para usuário ${userId} após modificação de dados`);
      }
    }

    return data;
  };

  // Sobrescrever métodos de resposta
  res.send = function(data) {
    invalidateOnSuccess(data);
    return originalSend.call(this, data);
  };

  res.json = function(data) {
    invalidateOnSuccess(data);
    return originalJson.call(this, data);
  };

  next();
};

/**
 * Invalidar cache específico por tipo de operação
 */
const invalidateSpecificCache = (cacheTypes = []) => {
  return (req, res, next) => {
    const originalSend = res.send;
    const originalJson = res.json;

    const invalidateOnSuccess = function(data) {
      const isSuccess = res.statusCode >= 200 && res.statusCode < 300;
      
      if (isSuccess && req.user?.id) {
        const userId = req.user.id;

        cacheTypes.forEach(cacheType => {
          for (const [key] of dashboardCache.cache.entries()) {
            if (key.includes(cacheType) && key.includes(`userId:${userId}`)) {
              dashboardCache.delete(key);
            }
          }
        });

        console.log(`🗑️ [CACHE] Cache específico invalidado: ${cacheTypes.join(', ')} para usuário ${userId}`);
      }

      return data;
    };

    res.send = function(data) {
      invalidateOnSuccess(data);
      return originalSend.call(this, data);
    };

    res.json = function(data) {
      invalidateOnSuccess(data);
      return originalJson.call(this, data);
    };

    next();
  };
};

/**
 * Limpar todo o cache (usar com cuidado)
 */
const clearAllCache = (req, res, next) => {
  dashboardCache.clear();
  console.log('🗑️ [CACHE] Todo o cache foi limpo');
  next();
};

/**
 * Middleware para adicionar estatísticas de cache nas respostas de desenvolvimento
 */
const addCacheStats = (req, res, next) => {
  if (process.env.NODE_ENV === 'development') {
    const originalJson = res.json;
    
    res.json = function(data) {
      const stats = dashboardCache.getStats();
      
      // Adicionar estatísticas de cache apenas em desenvolvimento
      if (typeof data === 'object' && data !== null) {
        data._cacheStats = stats;
      }
      
      return originalJson.call(this, data);
    };
  }
  
  next();
};

module.exports = {
  invalidateDashboardCache,
  invalidateSpecificCache,
  clearAllCache,
  addCacheStats
};
