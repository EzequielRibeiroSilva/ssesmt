class DeviceFingerprintService {
  constructor() {
    this.fingerprintCache = null;
    this.cacheExpiry = 5 * 60 * 1000; // 5 minutos
    this.cacheTimestamp = null;
  }

  /**
   * Coleta informações básicas do dispositivo
   * @returns {Object} Informações do dispositivo
   */
  collectDeviceInfo() {
    try {
      console.log('🔍 Coletando informações do dispositivo...');

      const deviceInfo = {
        // Informações do navegador
        userAgent: navigator.userAgent || 'Unknown',
        platform: navigator.platform || 'Unknown',
        language: navigator.language || 'Unknown',
        languages: navigator.languages || [],
        
        // Informações da tela
        screenResolution: `${screen.width}x${screen.height}`,
        screenAvailableResolution: `${screen.availWidth}x${screen.availHeight}`,
        colorDepth: screen.colorDepth || null,
        pixelDepth: screen.pixelDepth || null,
        devicePixelRatio: window.devicePixelRatio || 1,
        
        // Informações do viewport
        viewportWidth: window.innerWidth || document.documentElement.clientWidth,
        viewportHeight: window.innerHeight || document.documentElement.clientHeight,
        
        // Timezone e data
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown',
        timezoneOffset: new Date().getTimezoneOffset(),
        
        // Capacidades do navegador
        cookiesEnabled: navigator.cookieEnabled || false,
        onlineStatus: navigator.onLine || false,
        doNotTrack: navigator.doNotTrack || 'Unknown',
        
        // Hardware (quando disponível)
        hardwareConcurrency: navigator.hardwareConcurrency || null,
        deviceMemory: navigator.deviceMemory || null,
        
        // Touch support
        touchSupport: this.detectTouchSupport(),
        
        // Plugins (limitado por privacidade)
        pluginsCount: navigator.plugins ? navigator.plugins.length : 0,
        
        // WebGL info (para fingerprinting)
        webglInfo: this.getWebGLInfo(),
        
        // Canvas fingerprint (básico)
        canvasFingerprint: this.getCanvasFingerprint(),
        
        // Informações de conexão
        connectionInfo: this.getConnectionInfo()
      };

      console.log('✅ Informações do dispositivo coletadas:', {
        platform: deviceInfo.platform,
        browser: this.extractBrowserInfo(deviceInfo.userAgent),
        screen: deviceInfo.screenResolution,
        timezone: deviceInfo.timezone
      });

      return deviceInfo;

    } catch (error) {
      console.error('❌ Erro ao coletar informações do dispositivo:', error);
      return {
        error: error.message,
        userAgent: navigator.userAgent || 'Unknown',
        platform: navigator.platform || 'Unknown',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Detecta suporte a touch
   * @returns {boolean} Se suporta touch
   */
  detectTouchSupport() {
    return 'ontouchstart' in window || 
           navigator.maxTouchPoints > 0 || 
           navigator.msMaxTouchPoints > 0;
  }

  /**
   * Obtém informações do WebGL
   * @returns {Object} Informações do WebGL
   */
  getWebGLInfo() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      
      if (!gl) {
        return { supported: false };
      }

      return {
        supported: true,
        vendor: gl.getParameter(gl.VENDOR) || 'Unknown',
        renderer: gl.getParameter(gl.RENDERER) || 'Unknown',
        version: gl.getParameter(gl.VERSION) || 'Unknown',
        shadingLanguageVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION) || 'Unknown'
      };
    } catch (error) {
      return { supported: false, error: error.message };
    }
  }

  /**
   * Gera fingerprint básico do canvas
   * @returns {string} Hash do canvas
   */
  getCanvasFingerprint() {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Desenhar padrão simples
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillText('SSESMT Fingerprint 🔒', 2, 2);
      
      // Adicionar formas geométricas
      ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
      ctx.fillRect(100, 5, 80, 20);
      
      return canvas.toDataURL().slice(-50); // Últimos 50 caracteres
    } catch (error) {
      return 'canvas_error';
    }
  }

  /**
   * Obtém informações de conexão
   * @returns {Object} Informações de conexão
   */
  getConnectionInfo() {
    try {
      const connection = navigator.connection || 
                        navigator.mozConnection || 
                        navigator.webkitConnection;
      
      if (!connection) {
        return { supported: false };
      }

      return {
        supported: true,
        effectiveType: connection.effectiveType || 'Unknown',
        downlink: connection.downlink || null,
        rtt: connection.rtt || null,
        saveData: connection.saveData || false
      };
    } catch (error) {
      return { supported: false, error: error.message };
    }
  }

  /**
   * Extrai informações do navegador do user agent
   * @param {string} userAgent - String do user agent
   * @returns {Object} Informações do navegador
   */
  extractBrowserInfo(userAgent) {
    if (!userAgent) return { name: 'Unknown', version: 'Unknown' };

    const browsers = [
      { name: 'Chrome', pattern: /Chrome\/([0-9.]+)/ },
      { name: 'Firefox', pattern: /Firefox\/([0-9.]+)/ },
      { name: 'Safari', pattern: /Safari\/([0-9.]+)/ },
      { name: 'Edge', pattern: /Edge\/([0-9.]+)/ },
      { name: 'Opera', pattern: /Opera\/([0-9.]+)/ },
      { name: 'Internet Explorer', pattern: /MSIE ([0-9.]+)/ }
    ];

    for (const browser of browsers) {
      const match = userAgent.match(browser.pattern);
      if (match && !userAgent.includes('Chrome') || browser.name === 'Chrome') {
        return {
          name: browser.name,
          version: match[1] || 'Unknown'
        };
      }
    }

    return { name: 'Other', version: 'Unknown' };
  }

  /**
   * Coleta informações da aplicação
   * @param {Object} additionalInfo - Informações adicionais
   * @returns {Object} Informações da aplicação
   */
  collectApplicationInfo(additionalInfo = {}) {
    return {
      version: '1.0.0', // Versão da aplicação
      module: additionalInfo.module || 'unknown',
      pageUrl: window.location.href,
      referrer: document.referrer || null,
      title: document.title || null,
      sessionDuration: this.calculateSessionDuration(),
      previousPage: additionalInfo.previousPage || null,
      userRole: additionalInfo.userRole || null,
      companyId: additionalInfo.companyId || null,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Calcula duração da sessão (aproximada)
   * @returns {number} Duração em minutos
   */
  calculateSessionDuration() {
    try {
      const sessionStart = sessionStorage.getItem('sessionStart');
      if (!sessionStart) {
        sessionStorage.setItem('sessionStart', Date.now().toString());
        return 0;
      }
      
      const duration = (Date.now() - parseInt(sessionStart)) / (1000 * 60);
      return Math.round(duration);
    } catch (error) {
      return 0;
    }
  }

  /**
   * Gera fingerprint único do dispositivo
   * @param {Object} deviceInfo - Informações do dispositivo
   * @returns {string} Fingerprint único
   */
  generateFingerprint(deviceInfo) {
    try {
      // Elementos para o fingerprint (sem dados pessoais)
      const fingerprintElements = [
        deviceInfo.userAgent,
        deviceInfo.platform,
        deviceInfo.language,
        deviceInfo.screenResolution,
        deviceInfo.colorDepth,
        deviceInfo.timezone,
        deviceInfo.hardwareConcurrency,
        deviceInfo.touchSupport,
        deviceInfo.webglInfo?.renderer,
        deviceInfo.canvasFingerprint
      ].filter(Boolean); // Remove valores null/undefined

      // Criar string única
      const fingerprintString = fingerprintElements.join('|');
      
      // Gerar hash simples (não criptográfico, apenas para identificação)
      let hash = 0;
      for (let i = 0; i < fingerprintString.length; i++) {
        const char = fingerprintString.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Converter para 32bit integer
      }
      
      return Math.abs(hash).toString(36);
    } catch (error) {
      console.error('❌ Erro ao gerar fingerprint:', error);
      return 'error_' + Date.now().toString(36);
    }
  }

  /**
   * Coleta todos os metadados de contexto
   * @param {Object} additionalInfo - Informações adicionais
   * @returns {Object} Metadados completos
   */
  collectContextMetadata(additionalInfo = {}) {
    try {
      console.log('🔍 Coletando metadados de contexto...');

      // Verificar cache
      if (this.fingerprintCache && 
          this.cacheTimestamp && 
          (Date.now() - this.cacheTimestamp) < this.cacheExpiry) {
        console.log('📋 Usando metadados em cache');
        return {
          ...this.fingerprintCache,
          application: this.collectApplicationInfo(additionalInfo)
        };
      }

      // Coletar informações do dispositivo
      const deviceInfo = this.collectDeviceInfo();
      
      // Gerar fingerprint
      const fingerprint = this.generateFingerprint(deviceInfo);
      
      // Informações da aplicação
      const applicationInfo = this.collectApplicationInfo(additionalInfo);

      const contextMetadata = {
        device: {
          ...deviceInfo,
          fingerprint: fingerprint,
          browser: this.extractBrowserInfo(deviceInfo.userAgent)
        },
        application: applicationInfo,
        collection: {
          timestamp: new Date().toISOString(),
          version: '1.0',
          cached: false
        }
      };

      // Atualizar cache
      this.fingerprintCache = contextMetadata;
      this.cacheTimestamp = Date.now();

      console.log('✅ Metadados de contexto coletados:', {
        fingerprint: fingerprint,
        browser: contextMetadata.device.browser.name,
        platform: deviceInfo.platform
      });

      return contextMetadata;

    } catch (error) {
      console.error('❌ Erro ao coletar metadados:', error);
      return {
        device: { error: error.message },
        application: { error: error.message },
        collection: {
          timestamp: new Date().toISOString(),
          version: '1.0',
          error: true
        }
      };
    }
  }

  /**
   * Limpa cache de fingerprint
   */
  clearCache() {
    this.fingerprintCache = null;
    this.cacheTimestamp = null;
    console.log('🗑️ Cache de fingerprint limpo');
  }

  /**
   * Detecta possíveis anomalias no ambiente
   * @param {Object} deviceInfo - Informações do dispositivo
   * @returns {Array} Lista de anomalias detectadas
   */
  detectAnomalies(deviceInfo) {
    const anomalies = [];

    // Verificar user agent suspeito
    if (deviceInfo.userAgent && 
        (deviceInfo.userAgent.includes('bot') || 
         deviceInfo.userAgent.includes('crawler') ||
         deviceInfo.userAgent.includes('spider'))) {
      anomalies.push('User agent suspeito (bot/crawler)');
    }

    // Verificar resolução muito baixa
    if (deviceInfo.screenResolution) {
      const [width, height] = deviceInfo.screenResolution.split('x').map(Number);
      if (width < 800 || height < 600) {
        anomalies.push('Resolução de tela muito baixa');
      }
    }

    // Verificar timezone suspeito
    if (deviceInfo.timezone && 
        !deviceInfo.timezone.includes('America') && 
        !deviceInfo.timezone.includes('Brazil')) {
      anomalies.push('Timezone fora do Brasil');
    }

    // Verificar se cookies estão desabilitados
    if (!deviceInfo.cookiesEnabled) {
      anomalies.push('Cookies desabilitados');
    }

    return anomalies;
  }
}

export default new DeviceFingerprintService();
