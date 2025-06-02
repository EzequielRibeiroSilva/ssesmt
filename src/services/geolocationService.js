class GeolocationService {
  constructor() {
    this.defaultTimeout = 10000; // 10 segundos
    this.highAccuracyTimeout = 15000; // 15 segundos para alta precisão
    this.maxAge = 300000; // 5 minutos
  }

  /**
   * Verifica se geolocalização está disponível
   * @returns {boolean} Se geolocalização está disponível
   */
  isGeolocationAvailable() {
    return 'geolocation' in navigator;
  }

  /**
   * Solicita permissão de localização ao usuário
   * @returns {Promise<string>} Status da permissão
   */
  async requestLocationPermission() {
    try {
      if (!this.isGeolocationAvailable()) {
        throw new Error('Geolocalização não está disponível neste navegador');
      }

      // Verificar permissão atual
      if ('permissions' in navigator) {
        const permission = await navigator.permissions.query({ name: 'geolocation' });
        console.log('📍 Status atual da permissão:', permission.state);
        return permission.state;
      }

      // Fallback: tentar obter localização para verificar permissão
      await this.getCurrentPosition({ timeout: 1000 });
      return 'granted';

    } catch (error) {
      console.warn('⚠️ Erro ao verificar permissão:', error.message);
      return 'denied';
    }
  }

  /**
   * Obtém localização atual do usuário
   * @param {Object} options - Opções de geolocalização
   * @returns {Promise<Object>} Dados de localização
   */
  async getCurrentPosition(options = {}) {
    return new Promise((resolve, reject) => {
      if (!this.isGeolocationAvailable()) {
        reject(new Error('Geolocalização não está disponível'));
        return;
      }

      console.log('📍 Solicitando localização atual...');

      const defaultOptions = {
        enableHighAccuracy: true,
        timeout: this.highAccuracyTimeout,
        maximumAge: this.maxAge
      };

      const finalOptions = { ...defaultOptions, ...options };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log('✅ Localização obtida com sucesso:', {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });

          const locationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude,
            altitudeAccuracy: position.coords.altitudeAccuracy,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: new Date(position.timestamp).toISOString(),
            source: 'gps'
          };

          resolve(locationData);
        },
        (error) => {
          console.error('❌ Erro ao obter localização:', error);
          
          let errorMessage = 'Erro desconhecido';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Permissão de localização negada pelo usuário';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Localização não disponível';
              break;
            case error.TIMEOUT:
              errorMessage = 'Timeout ao obter localização';
              break;
          }

          reject(new Error(errorMessage));
        },
        finalOptions
      );
    });
  }

  /**
   * Obtém localização com fallback para baixa precisão
   * @returns {Promise<Object>} Dados de localização
   */
  async getCurrentPositionWithFallback() {
    try {
      // Tentar primeiro com alta precisão
      console.log('📍 Tentando obter localização com alta precisão...');
      return await this.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: this.highAccuracyTimeout
      });
    } catch (error) {
      console.warn('⚠️ Alta precisão falhou, tentando baixa precisão...', error.message);
      
      try {
        // Fallback para baixa precisão
        return await this.getCurrentPosition({
          enableHighAccuracy: false,
          timeout: this.defaultTimeout
        });
      } catch (fallbackError) {
        console.error('❌ Ambas as tentativas falharam:', fallbackError.message);
        throw fallbackError;
      }
    }
  }

  /**
   * Monitora localização em tempo real
   * @param {Function} callback - Callback para receber atualizações
   * @param {Object} options - Opções de monitoramento
   * @returns {number} ID do watcher
   */
  watchPosition(callback, options = {}) {
    if (!this.isGeolocationAvailable()) {
      throw new Error('Geolocalização não está disponível');
    }

    console.log('📍 Iniciando monitoramento de localização...');

    const defaultOptions = {
      enableHighAccuracy: true,
      timeout: this.defaultTimeout,
      maximumAge: this.maxAge
    };

    const finalOptions = { ...defaultOptions, ...options };

    return navigator.geolocation.watchPosition(
      (position) => {
        const locationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          altitude: position.coords.altitude,
          altitudeAccuracy: position.coords.altitudeAccuracy,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: new Date(position.timestamp).toISOString(),
          source: 'gps_watch'
        };

        callback(locationData);
      },
      (error) => {
        console.error('❌ Erro no monitoramento:', error);
        callback(null, error);
      },
      finalOptions
    );
  }

  /**
   * Para o monitoramento de localização
   * @param {number} watchId - ID do watcher
   */
  clearWatch(watchId) {
    if (watchId && this.isGeolocationAvailable()) {
      navigator.geolocation.clearWatch(watchId);
      console.log('📍 Monitoramento de localização parado');
    }
  }

  /**
   * Calcula distância entre dois pontos (Haversine)
   * @param {number} lat1 - Latitude do ponto 1
   * @param {number} lon1 - Longitude do ponto 1
   * @param {number} lat2 - Latitude do ponto 2
   * @param {number} lon2 - Longitude do ponto 2
   * @returns {number} Distância em metros
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Raio da Terra em metros
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  /**
   * Valida se localização está dentro de área permitida
   * @param {Object} userLocation - Localização do usuário
   * @param {Object} workLocation - Localização do trabalho
   * @param {number} radius - Raio permitido em metros
   * @returns {Object} Resultado da validação
   */
  validateWorkLocation(userLocation, workLocation, radius = 500) {
    try {
      if (!userLocation || !workLocation) {
        return {
          valid: false,
          error: 'Localizações não fornecidas'
        };
      }

      const distance = this.calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        workLocation.latitude,
        workLocation.longitude
      );

      const withinArea = distance <= radius;

      return {
        valid: withinArea,
        distance: Math.round(distance),
        allowedRadius: radius,
        withinArea: withinArea,
        workLocation: workLocation
      };

    } catch (error) {
      return {
        valid: false,
        error: error.message
      };
    }
  }

  /**
   * Formata coordenadas para exibição
   * @param {number} latitude - Latitude
   * @param {number} longitude - Longitude
   * @returns {string} Coordenadas formatadas
   */
  formatCoordinates(latitude, longitude) {
    if (!latitude || !longitude) return 'Coordenadas não disponíveis';
    
    return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
  }

  /**
   * Gera URL do Google Maps
   * @param {number} latitude - Latitude
   * @param {number} longitude - Longitude
   * @returns {string} URL do Google Maps
   */
  generateMapsUrl(latitude, longitude) {
    if (!latitude || !longitude) return null;
    
    return `https://maps.google.com/?q=${latitude},${longitude}`;
  }

  /**
   * Avalia qualidade da localização
   * @param {Object} locationData - Dados de localização
   * @returns {Object} Avaliação da qualidade
   */
  assessLocationQuality(locationData) {
    if (!locationData || !locationData.accuracy) {
      return {
        quality: 'unknown',
        score: 0,
        description: 'Precisão não disponível'
      };
    }

    const accuracy = locationData.accuracy;
    let quality, score, description;

    if (accuracy <= 5) {
      quality = 'excellent';
      score = 100;
      description = 'Excelente precisão (≤5m)';
    } else if (accuracy <= 10) {
      quality = 'very_good';
      score = 90;
      description = 'Muito boa precisão (≤10m)';
    } else if (accuracy <= 20) {
      quality = 'good';
      score = 75;
      description = 'Boa precisão (≤20m)';
    } else if (accuracy <= 50) {
      quality = 'fair';
      score = 50;
      description = 'Precisão razoável (≤50m)';
    } else if (accuracy <= 100) {
      quality = 'poor';
      score = 25;
      description = 'Precisão baixa (≤100m)';
    } else {
      quality = 'very_poor';
      score = 10;
      description = 'Precisão muito baixa (>100m)';
    }

    return {
      quality,
      score,
      description,
      accuracy: accuracy
    };
  }

  /**
   * Cria objeto de localização para envio ao backend
   * @param {Object} locationData - Dados de localização
   * @returns {Object} Objeto formatado para backend
   */
  createLocationPayload(locationData) {
    if (!locationData) return null;

    const quality = this.assessLocationQuality(locationData);

    return {
      latitude: locationData.latitude,
      longitude: locationData.longitude,
      accuracy: locationData.accuracy,
      altitude: locationData.altitude,
      altitudeAccuracy: locationData.altitudeAccuracy,
      heading: locationData.heading,
      speed: locationData.speed,
      timestamp: locationData.timestamp,
      source: locationData.source,
      quality: quality.quality,
      qualityScore: quality.score
    };
  }
}

export default new GeolocationService();
