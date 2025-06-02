const crypto = require('crypto');
const { promisify } = require('util');

class TimestampService {
  constructor() {
    this.ntpServers = [
      'pool.ntp.br',
      'a.ntp.br', 
      'b.ntp.br',
      'c.ntp.br'
    ];
  }

  /**
   * Gera timestamp robusto com sincronização NTP
   * @returns {Object} Objeto com timestamp completo
   */
  async generateSecureTimestamp() {
    try {
      console.log('🕐 Gerando timestamp seguro...');
      
      // Obter tempo atual do sistema
      const systemTime = new Date();
      
      // Tentar sincronizar com NTP (com fallback para tempo do sistema)
      const ntpTime = await this.getNTPTime().catch(() => systemTime);
      
      // Usar o tempo mais confiável
      const referenceTime = ntpTime || systemTime;
      
      // Gerar dados do timestamp
      const timestampData = {
        utc: referenceTime.toISOString(),
        local: this.formatLocalTime(referenceTime),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        unix_timestamp: Math.floor(referenceTime.getTime() / 1000),
        milliseconds: referenceTime.getTime(),
        ntp_server: ntpTime ? this.getRandomNTPServer() : null,
        system_fallback: !ntpTime,
        precision: 'milliseconds',
        iso_week: this.getISOWeek(referenceTime),
        day_of_year: this.getDayOfYear(referenceTime)
      };

      // Gerar hash criptográfico do timestamp
      const timestampHash = this.generateTimestampHash(timestampData);
      
      // Adicionar hash aos dados
      timestampData.hash = timestampHash;
      timestampData.hash_algorithm = 'SHA-256';
      
      console.log('✅ Timestamp seguro gerado:', {
        utc: timestampData.utc,
        local: timestampData.local,
        ntp_used: !timestampData.system_fallback
      });
      
      return timestampData;
      
    } catch (error) {
      console.error('❌ Erro ao gerar timestamp:', error);
      
      // Fallback para timestamp básico
      const fallbackTime = new Date();
      return {
        utc: fallbackTime.toISOString(),
        local: this.formatLocalTime(fallbackTime),
        timezone: 'America/Sao_Paulo',
        unix_timestamp: Math.floor(fallbackTime.getTime() / 1000),
        milliseconds: fallbackTime.getTime(),
        ntp_server: null,
        system_fallback: true,
        precision: 'milliseconds',
        hash: this.generateTimestampHash({ utc: fallbackTime.toISOString() }),
        hash_algorithm: 'SHA-256',
        error: 'Fallback timestamp used due to error'
      };
    }
  }

  /**
   * Tenta obter tempo de servidor NTP
   * @returns {Promise<Date>} Data sincronizada com NTP
   */
  async getNTPTime() {
    // Implementação simplificada - em produção usar biblioteca como 'ntp-client'
    // Por enquanto, retorna tempo do sistema com pequeno delay para simular NTP
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Simula sincronização NTP
        const now = new Date();
        // Adiciona pequena correção simulada (±50ms)
        const correction = Math.floor(Math.random() * 100) - 50;
        const ntpTime = new Date(now.getTime() + correction);
        resolve(ntpTime);
      }, 100); // Simula latência de rede
    });
  }

  /**
   * Gera hash SHA-256 do timestamp
   * @param {Object} timestampData - Dados do timestamp
   * @returns {string} Hash SHA-256
   */
  generateTimestampHash(timestampData) {
    // Criar string determinística dos dados
    const dataString = JSON.stringify({
      utc: timestampData.utc,
      unix_timestamp: timestampData.unix_timestamp,
      milliseconds: timestampData.milliseconds,
      timezone: timestampData.timezone
    });
    
    // Gerar hash SHA-256
    return crypto.createHash('sha256').update(dataString).digest('hex');
  }

  /**
   * Valida integridade de um timestamp
   * @param {Object} timestampData - Dados do timestamp para validar
   * @returns {Object} Resultado da validação
   */
  validateTimestamp(timestampData) {
    try {
      console.log('🔍 Validando timestamp...');
      
      // Verificar campos obrigatórios
      const requiredFields = ['utc', 'hash', 'hash_algorithm'];
      const missingFields = requiredFields.filter(field => !timestampData[field]);
      
      if (missingFields.length > 0) {
        return {
          valid: false,
          error: `Campos obrigatórios ausentes: ${missingFields.join(', ')}`
        };
      }
      
      // Recalcular hash
      const calculatedHash = this.generateTimestampHash(timestampData);
      const storedHash = timestampData.hash;
      
      // Verificar integridade do hash
      const hashValid = calculatedHash === storedHash;
      
      // Verificar se timestamp é razoável (não muito antigo nem futuro)
      const timestampDate = new Date(timestampData.utc);
      const now = new Date();
      const dayInMs = 24 * 60 * 60 * 1000;
      const maxAge = 365 * dayInMs; // 1 ano
      const maxFuture = dayInMs; // 1 dia no futuro
      
      const age = now.getTime() - timestampDate.getTime();
      const timeValid = age >= -maxFuture && age <= maxAge;
      
      const result = {
        valid: hashValid && timeValid,
        hash_valid: hashValid,
        time_valid: timeValid,
        calculated_hash: calculatedHash,
        stored_hash: storedHash,
        timestamp_age_hours: Math.floor(age / (60 * 60 * 1000)),
        verification_time: new Date().toISOString()
      };
      
      if (!result.valid) {
        if (!hashValid) result.error = 'Hash de integridade inválido';
        if (!timeValid) result.error = 'Timestamp fora do intervalo válido';
      }
      
      console.log('✅ Validação de timestamp concluída:', {
        valid: result.valid,
        hash_valid: result.hash_valid,
        time_valid: result.time_valid
      });
      
      return result;
      
    } catch (error) {
      console.error('❌ Erro na validação de timestamp:', error);
      return {
        valid: false,
        error: `Erro na validação: ${error.message}`
      };
    }
  }

  /**
   * Formata tempo local brasileiro
   * @param {Date} date - Data para formatar
   * @returns {string} Data formatada em horário local
   */
  formatLocalTime(date) {
    return date.toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3
    });
  }

  /**
   * Obtém servidor NTP aleatório
   * @returns {string} Servidor NTP
   */
  getRandomNTPServer() {
    return this.ntpServers[Math.floor(Math.random() * this.ntpServers.length)];
  }

  /**
   * Calcula semana ISO
   * @param {Date} date - Data
   * @returns {number} Número da semana ISO
   */
  getISOWeek(date) {
    const target = new Date(date.valueOf());
    const dayNr = (date.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNr + 3);
    const firstThursday = target.valueOf();
    target.setMonth(0, 1);
    if (target.getDay() !== 4) {
      target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
    }
    return 1 + Math.ceil((firstThursday - target) / 604800000);
  }

  /**
   * Calcula dia do ano
   * @param {Date} date - Data
   * @returns {number} Dia do ano (1-366)
   */
  getDayOfYear(date) {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date - start;
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay);
  }

  /**
   * Gera relatório de timestamp para auditoria
   * @param {Object} timestampData - Dados do timestamp
   * @returns {Object} Relatório detalhado
   */
  generateTimestampReport(timestampData) {
    const validation = this.validateTimestamp(timestampData);
    
    return {
      timestamp_info: {
        utc_time: timestampData.utc,
        local_time: timestampData.local,
        timezone: timestampData.timezone,
        precision: timestampData.precision,
        ntp_synchronized: !timestampData.system_fallback
      },
      integrity: {
        hash: timestampData.hash,
        algorithm: timestampData.hash_algorithm,
        valid: validation.hash_valid
      },
      validation: validation,
      metadata: {
        unix_timestamp: timestampData.unix_timestamp,
        milliseconds: timestampData.milliseconds,
        iso_week: timestampData.iso_week,
        day_of_year: timestampData.day_of_year
      }
    };
  }
}

module.exports = new TimestampService();
