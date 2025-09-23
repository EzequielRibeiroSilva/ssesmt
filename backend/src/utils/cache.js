/**
 * Sistema de cache simples em memória para melhorar performance do dashboard
 */

class MemoryCache {
  constructor() {
    this.cache = new Map();
    this.defaultTTL = 5 * 60 * 1000; // 5 minutos em milliseconds
  }

  /**
   * Gerar chave de cache baseada nos parâmetros
   */
  generateKey(prefix, params = {}) {
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}:${params[key]}`)
      .join('|');
    return `${prefix}:${sortedParams}`;
  }

  /**
   * Armazenar dados no cache
   */
  set(key, data, ttl = this.defaultTTL) {
    const expiresAt = Date.now() + ttl;
    this.cache.set(key, {
      data,
      expiresAt
    });
    
    // Limpar cache expirado periodicamente
    this.cleanExpired();
  }

  /**
   * Recuperar dados do cache
   */
  get(key) {
    const cached = this.cache.get(key);
    
    if (!cached) {
      return null;
    }

    // Verificar se expirou
    if (Date.now() > cached.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Remover item específico do cache
   */
  delete(key) {
    return this.cache.delete(key);
  }

  /**
   * Limpar todo o cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Limpar itens expirados
   */
  cleanExpired() {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now > value.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Obter estatísticas do cache
   */
  getStats() {
    const now = Date.now();
    let expired = 0;
    let active = 0;

    for (const [key, value] of this.cache.entries()) {
      if (now > value.expiresAt) {
        expired++;
      } else {
        active++;
      }
    }

    return {
      total: this.cache.size,
      active,
      expired
    };
  }

  /**
   * Wrapper para cache com função
   */
  async getOrSet(key, fetchFunction, ttl = this.defaultTTL) {
    // Tentar buscar do cache primeiro
    const cached = this.get(key);
    if (cached !== null) {
      return cached;
    }

    // Se não estiver no cache, executar função e armazenar resultado
    try {
      const data = await fetchFunction();
      this.set(key, data, ttl);
      return data;
    } catch (error) {
      // Em caso de erro, não armazenar no cache
      throw error;
    }
  }
}

// Instância singleton do cache
const dashboardCache = new MemoryCache();

// Limpar cache expirado a cada 10 minutos
setInterval(() => {
  dashboardCache.cleanExpired();
}, 10 * 60 * 1000);

module.exports = {
  dashboardCache,
  MemoryCache
};
