const redis = require('redis');

class CacheService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.init();
  }

  async init() {
    try {
      // TEMPORARIAMENTE DESABILITADO - Redis causando problemas
      console.log('⚠️  Redis temporariamente desabilitado para correção de dados');
      this.isConnected = false;
      return;

      // Configurar cliente Redis
      this.client = redis.createClient({
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
        retryDelayOnFailover: 100,
        enableOfflineQueue: false
      });

      // Event listeners
      this.client.on('connect', () => {
        console.log('🔗 Conectado ao Redis');
        this.isConnected = true;
      });

      this.client.on('error', (err) => {
        console.error('❌ Erro no Redis:', err.message);
        this.isConnected = false;
      });

      this.client.on('end', () => {
        console.log('🔌 Conexão Redis encerrada');
        this.isConnected = false;
      });

      // Conectar
      await this.client.connect();
    } catch (error) {
      console.error('❌ Falha ao conectar Redis:', error.message);
      console.log('⚠️  Cache desabilitado - funcionando sem Redis');
      this.isConnected = false;
    }
  }

  /**
   * Verificar se o cache está disponível
   */
  isAvailable() {
    return this.isConnected && this.client;
  }

  /**
   * Obter valor do cache
   */
  async get(key) {
    if (!this.isAvailable()) return null;

    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Erro ao obter cache:', error);
      return null;
    }
  }

  /**
   * Definir valor no cache
   */
  async set(key, value, ttlSeconds = 300) {
    if (!this.isAvailable()) return false;

    try {
      await this.client.setEx(key, ttlSeconds, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Erro ao definir cache:', error);
      return false;
    }
  }

  /**
   * Deletar chave do cache
   */
  async del(key) {
    if (!this.isAvailable()) return false;

    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('Erro ao deletar cache:', error);
      return false;
    }
  }

  /**
   * Deletar múltiplas chaves por padrão
   */
  async delPattern(pattern) {
    if (!this.isAvailable()) return false;

    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(keys);
      }
      return true;
    } catch (error) {
      console.error('Erro ao deletar padrão de cache:', error);
      return false;
    }
  }

  /**
   * Gerar chave de cache para estatísticas de auditoria
   */
  getAuditStatsKey(companyId, period) {
    return `audit:stats:${companyId}:${period}`;
  }

  /**
   * Gerar chave de cache para logs de auditoria
   */
  getAuditLogsKey(companyId, filters) {
    const filterHash = Buffer.from(JSON.stringify(filters)).toString('base64');
    return `audit:logs:${companyId}:${filterHash}`;
  }

  /**
   * Invalidar cache de auditoria para uma empresa
   */
  async invalidateAuditCache(companyId) {
    if (!this.isAvailable()) return false;

    try {
      await this.delPattern(`audit:*:${companyId}:*`);
      console.log(`🗑️  Cache de auditoria invalidado para empresa ${companyId}`);
      return true;
    } catch (error) {
      console.error('Erro ao invalidar cache de auditoria:', error);
      return false;
    }
  }

  /**
   * Fechar conexão
   */
  async close() {
    if (this.client) {
      await this.client.quit();
    }
  }
}

// Singleton
const cacheService = new CacheService();

module.exports = cacheService;
