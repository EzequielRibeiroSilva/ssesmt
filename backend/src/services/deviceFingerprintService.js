const crypto = require('crypto');

class DeviceFingerprintService {
  /**
   * Processa metadados de contexto recebidos do frontend
   * @param {Object} frontendData - Dados coletados no frontend
   * @param {Object} req - Objeto request do Express
   * @returns {Object} Metadados completos de contexto
   */
  processContextMetadata(frontendData, req) {
    try {
      console.log('🔍 Processando metadados de contexto...');

      // Dados do dispositivo (frontend)
      const deviceData = this.processDeviceData(frontendData.device || {});
      
      // Dados de rede (backend)
      const networkData = this.processNetworkData(req);
      
      // Dados da aplicação
      const applicationData = this.processApplicationData(req, frontendData.application || {});
      
      // Gerar fingerprint único
      const fingerprint = this.generateDeviceFingerprint({
        device: deviceData,
        network: networkData,
        application: applicationData
      });

      // Estrutura completa dos metadados
      const contextMetadata = {
        device: deviceData,
        network: networkData,
        application: applicationData,
        fingerprint: fingerprint,
        collection_timestamp: new Date().toISOString(),
        version: '1.0'
      };

      console.log('✅ Metadados de contexto processados:', {
        fingerprint: fingerprint.substring(0, 16) + '...',
        device_type: deviceData.platform,
        browser: deviceData.browser_name,
        ip: networkData.ip_address
      });

      return contextMetadata;

    } catch (error) {
      console.error('❌ Erro ao processar metadados:', error);
      
      // Retornar dados mínimos em caso de erro
      return {
        device: { error: error.message },
        network: { error: error.message },
        application: { error: error.message },
        fingerprint: null,
        collection_timestamp: new Date().toISOString(),
        version: '1.0'
      };
    }
  }

  /**
   * Processa dados do dispositivo coletados no frontend
   * @param {Object} deviceData - Dados do dispositivo
   * @returns {Object} Dados processados do dispositivo
   */
  processDeviceData(deviceData) {
    return {
      user_agent: deviceData.userAgent || 'Unknown',
      platform: deviceData.platform || 'Unknown',
      browser_name: this.extractBrowserName(deviceData.userAgent),
      browser_version: this.extractBrowserVersion(deviceData.userAgent),
      language: deviceData.language || 'Unknown',
      languages: deviceData.languages || [],
      screen: {
        resolution: deviceData.screenResolution || 'Unknown',
        color_depth: deviceData.colorDepth || null,
        pixel_ratio: deviceData.devicePixelRatio || null
      },
      timezone: deviceData.timezone || 'Unknown',
      cookies_enabled: deviceData.cookiesEnabled || false,
      online_status: deviceData.onlineStatus || false,
      touch_support: deviceData.touchSupport || false,
      hardware: {
        cpu_cores: deviceData.hardwareConcurrency || null,
        memory: deviceData.deviceMemory || null
      }
    };
  }

  /**
   * Processa dados de rede do request
   * @param {Object} req - Request do Express
   * @returns {Object} Dados de rede
   */
  processNetworkData(req) {
    return {
      ip_address: this.getClientIP(req),
      forwarded_for: req.headers['x-forwarded-for'] || null,
      real_ip: req.headers['x-real-ip'] || null,
      user_agent: req.headers['user-agent'] || null,
      referer: req.headers.referer || null,
      accept_language: req.headers['accept-language'] || null,
      accept_encoding: req.headers['accept-encoding'] || null,
      connection: req.headers.connection || null,
      host: req.headers.host || null,
      origin: req.headers.origin || null,
      session_id: req.sessionID || null
    };
  }

  /**
   * Processa dados da aplicação
   * @param {Object} req - Request do Express
   * @param {Object} appData - Dados da aplicação do frontend
   * @returns {Object} Dados da aplicação
   */
  processApplicationData(req, appData) {
    return {
      version: appData.version || '1.0.0',
      module: appData.module || 'unknown',
      page_url: appData.pageUrl || req.originalUrl,
      user_role: req.user?.type || 'unknown',
      user_id: req.user?.id || null,
      company_id: appData.companyId || null,
      session_duration: appData.sessionDuration || null,
      previous_page: appData.previousPage || null,
      viewport: {
        width: appData.viewportWidth || null,
        height: appData.viewportHeight || null
      }
    };
  }

  /**
   * Extrai nome do navegador do user agent
   * @param {string} userAgent - String do user agent
   * @returns {string} Nome do navegador
   */
  extractBrowserName(userAgent) {
    if (!userAgent) return 'Unknown';
    
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    if (userAgent.includes('Opera')) return 'Opera';
    if (userAgent.includes('Internet Explorer')) return 'Internet Explorer';
    
    return 'Other';
  }

  /**
   * Extrai versão do navegador do user agent
   * @param {string} userAgent - String do user agent
   * @returns {string} Versão do navegador
   */
  extractBrowserVersion(userAgent) {
    if (!userAgent) return 'Unknown';
    
    const patterns = [
      /Chrome\/([0-9.]+)/,
      /Firefox\/([0-9.]+)/,
      /Safari\/([0-9.]+)/,
      /Edge\/([0-9.]+)/,
      /Opera\/([0-9.]+)/
    ];
    
    for (const pattern of patterns) {
      const match = userAgent.match(pattern);
      if (match) return match[1];
    }
    
    return 'Unknown';
  }

  /**
   * Obtém IP real do cliente
   * @param {Object} req - Request do Express
   * @returns {string} IP do cliente
   */
  getClientIP(req) {
    return req.headers['x-forwarded-for']?.split(',')[0] ||
           req.headers['x-real-ip'] ||
           req.connection?.remoteAddress ||
           req.socket?.remoteAddress ||
           req.ip ||
           'Unknown';
  }

  /**
   * Gera fingerprint único do dispositivo
   * @param {Object} contextData - Dados completos de contexto
   * @returns {string} Fingerprint SHA-256
   */
  generateDeviceFingerprint(contextData) {
    // Elementos para o fingerprint (sem dados pessoais)
    const fingerprintElements = {
      user_agent: contextData.device.user_agent,
      platform: contextData.device.platform,
      language: contextData.device.language,
      screen_resolution: contextData.device.screen.resolution,
      color_depth: contextData.device.screen.color_depth,
      timezone: contextData.device.timezone,
      cpu_cores: contextData.device.hardware.cpu_cores,
      touch_support: contextData.device.touch_support,
      // Não incluir IP para permitir mudanças de rede
      browser_name: contextData.device.browser_name,
      browser_version: contextData.device.browser_version
    };

    // Criar string determinística
    const fingerprintString = JSON.stringify(fingerprintElements, Object.keys(fingerprintElements).sort());
    
    // Gerar hash SHA-256
    return crypto.createHash('sha256').update(fingerprintString).digest('hex');
  }

  /**
   * Valida consistência dos metadados
   * @param {Object} contextMetadata - Metadados para validar
   * @returns {Object} Resultado da validação
   */
  validateContextMetadata(contextMetadata) {
    const issues = [];
    
    // Verificar campos obrigatórios
    if (!contextMetadata.fingerprint) {
      issues.push('Fingerprint ausente');
    }
    
    if (!contextMetadata.device?.user_agent) {
      issues.push('User agent ausente');
    }
    
    if (!contextMetadata.network?.ip_address || contextMetadata.network.ip_address === 'Unknown') {
      issues.push('IP address não identificado');
    }
    
    // Verificar consistência do fingerprint
    if (contextMetadata.fingerprint) {
      try {
        const calculatedFingerprint = this.generateDeviceFingerprint(contextMetadata);
        if (calculatedFingerprint !== contextMetadata.fingerprint) {
          issues.push('Fingerprint inconsistente');
        }
      } catch (error) {
        issues.push(`Erro na validação do fingerprint: ${error.message}`);
      }
    }
    
    return {
      valid: issues.length === 0,
      issues: issues,
      validation_timestamp: new Date().toISOString()
    };
  }

  /**
   * Detecta possíveis anomalias nos metadados
   * @param {Object} contextMetadata - Metadados para analisar
   * @param {Object} previousMetadata - Metadados de sessão anterior (opcional)
   * @returns {Object} Análise de anomalias
   */
  detectAnomalies(contextMetadata, previousMetadata = null) {
    const anomalies = [];
    const warnings = [];
    
    // Verificar user agent suspeito
    const userAgent = contextMetadata.device?.user_agent;
    if (userAgent && (userAgent.includes('bot') || userAgent.includes('crawler'))) {
      anomalies.push('User agent suspeito (bot/crawler)');
    }
    
    // Verificar resolução de tela muito baixa
    const resolution = contextMetadata.device?.screen?.resolution;
    if (resolution && resolution.includes('x')) {
      const [width, height] = resolution.split('x').map(Number);
      if (width < 800 || height < 600) {
        warnings.push('Resolução de tela muito baixa');
      }
    }
    
    // Comparar com metadados anteriores se disponível
    if (previousMetadata) {
      if (contextMetadata.fingerprint !== previousMetadata.fingerprint) {
        warnings.push('Fingerprint do dispositivo mudou');
      }
      
      if (contextMetadata.network?.ip_address !== previousMetadata.network?.ip_address) {
        warnings.push('Endereço IP mudou');
      }
    }
    
    // Verificar timezone suspeito
    const timezone = contextMetadata.device?.timezone;
    if (timezone && !timezone.includes('America/Sao_Paulo') && !timezone.includes('Brazil')) {
      warnings.push('Timezone fora do Brasil');
    }
    
    return {
      has_anomalies: anomalies.length > 0,
      has_warnings: warnings.length > 0,
      anomalies: anomalies,
      warnings: warnings,
      risk_level: this.calculateRiskLevel(anomalies, warnings),
      analysis_timestamp: new Date().toISOString()
    };
  }

  /**
   * Calcula nível de risco baseado em anomalias
   * @param {Array} anomalies - Lista de anomalias
   * @param {Array} warnings - Lista de avisos
   * @returns {string} Nível de risco: low, medium, high
   */
  calculateRiskLevel(anomalies, warnings) {
    if (anomalies.length >= 2) return 'high';
    if (anomalies.length === 1) return 'medium';
    if (warnings.length >= 3) return 'medium';
    if (warnings.length >= 1) return 'low';
    return 'low';
  }

  /**
   * Gera relatório de metadados para auditoria
   * @param {Object} contextMetadata - Metadados de contexto
   * @returns {Object} Relatório formatado
   */
  generateContextReport(contextMetadata) {
    const validation = this.validateContextMetadata(contextMetadata);
    const anomalies = this.detectAnomalies(contextMetadata);
    
    return {
      device_info: {
        fingerprint: contextMetadata.fingerprint,
        platform: contextMetadata.device?.platform,
        browser: `${contextMetadata.device?.browser_name} ${contextMetadata.device?.browser_version}`,
        screen_resolution: contextMetadata.device?.screen?.resolution,
        timezone: contextMetadata.device?.timezone
      },
      network_info: {
        ip_address: contextMetadata.network?.ip_address,
        session_id: contextMetadata.network?.session_id,
        host: contextMetadata.network?.host
      },
      application_info: {
        version: contextMetadata.application?.version,
        module: contextMetadata.application?.module,
        user_role: contextMetadata.application?.user_role
      },
      validation: validation,
      security_analysis: anomalies,
      collection_info: {
        timestamp: contextMetadata.collection_timestamp,
        version: contextMetadata.version
      }
    };
  }
}

module.exports = new DeviceFingerprintService();
