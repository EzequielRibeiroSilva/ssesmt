const crypto = require('crypto');

class GeolocationService {
  constructor() {
    // Configurações padrão
    this.defaultWorkRadius = 500; // metros
    this.maxAccuracyRadius = 100; // metros para considerar precisão boa
    this.geocodingTimeout = 5000; // 5 segundos
  }

  /**
   * Processa dados de geolocalização recebidos do frontend
   * @param {Object} locationData - Dados de localização do navegador
   * @param {Object} workLocation - Localização do local de trabalho
   * @returns {Object} Dados processados de geolocalização
   */
  async processGeolocation(locationData, workLocation = null) {
    try {
      console.log('📍 Processando geolocalização...');
      
      // Validar dados de entrada
      if (!this.validateLocationData(locationData)) {
        throw new Error('Dados de localização inválidos');
      }

      // Estrutura base dos dados
      const geolocationData = {
        coordinates: {
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          accuracy: locationData.accuracy,
          altitude: locationData.altitude || null,
          altitude_accuracy: locationData.altitudeAccuracy || null,
          heading: locationData.heading || null,
          speed: locationData.speed || null
        },
        timestamp: locationData.timestamp || new Date().toISOString(),
        source: 'gps',
        quality: this.assessLocationQuality(locationData),
        address: null,
        validation: null
      };

      // Tentar obter endereço (geocoding reverso)
      try {
        geolocationData.address = await this.reverseGeocode(
          locationData.latitude, 
          locationData.longitude
        );
      } catch (error) {
        console.warn('⚠️ Falha no geocoding reverso:', error.message);
        geolocationData.address = {
          error: 'Geocoding não disponível',
          coordinates_only: true
        };
      }

      // Validar proximidade com local de trabalho
      if (workLocation) {
        geolocationData.validation = this.validateWorkLocation(
          locationData,
          workLocation
        );
      }

      // Gerar hash de integridade
      geolocationData.integrity_hash = this.generateLocationHash(geolocationData);

      console.log('✅ Geolocalização processada:', {
        coordinates: `${locationData.latitude}, ${locationData.longitude}`,
        accuracy: `${locationData.accuracy}m`,
        quality: geolocationData.quality,
        address_found: !!geolocationData.address?.street
      });

      return geolocationData;

    } catch (error) {
      console.error('❌ Erro ao processar geolocalização:', error);
      
      // Retornar dados mínimos em caso de erro
      return {
        coordinates: {
          latitude: locationData?.latitude || null,
          longitude: locationData?.longitude || null,
          accuracy: locationData?.accuracy || null
        },
        timestamp: new Date().toISOString(),
        source: 'error_fallback',
        quality: 'unknown',
        address: { error: error.message },
        validation: { error: error.message },
        integrity_hash: null
      };
    }
  }

  /**
   * Valida dados de localização básicos
   * @param {Object} locationData - Dados para validar
   * @returns {boolean} Se os dados são válidos
   */
  validateLocationData(locationData) {
    if (!locationData) return false;
    
    const { latitude, longitude, accuracy } = locationData;
    
    // Verificar se coordenadas existem e são números válidos
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return false;
    }
    
    // Verificar se coordenadas estão em faixas válidas
    if (latitude < -90 || latitude > 90) return false;
    if (longitude < -180 || longitude > 180) return false;
    
    // Verificar precisão
    if (accuracy && (typeof accuracy !== 'number' || accuracy < 0)) {
      return false;
    }
    
    return true;
  }

  /**
   * Avalia qualidade da localização
   * @param {Object} locationData - Dados de localização
   * @returns {string} Qualidade: excellent, good, fair, poor
   */
  assessLocationQuality(locationData) {
    const accuracy = locationData.accuracy;
    
    if (!accuracy) return 'unknown';
    
    if (accuracy <= 5) return 'excellent';      // ≤ 5m
    if (accuracy <= 20) return 'good';          // ≤ 20m
    if (accuracy <= 100) return 'fair';         // ≤ 100m
    return 'poor';                              // > 100m
  }

  /**
   * Geocoding reverso simplificado (mock)
   * Em produção, usar API do Google Maps, OpenStreetMap, etc.
   * @param {number} latitude - Latitude
   * @param {number} longitude - Longitude
   * @returns {Object} Dados do endereço
   */
  async reverseGeocode(latitude, longitude) {
    // Simulação de geocoding reverso
    // Em produção, integrar com API real
    
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Verificar se está no Brasil (aproximadamente)
        if (latitude >= -35 && latitude <= 5 && longitude >= -75 && longitude <= -30) {
          resolve({
            street: 'Endereço não disponível',
            number: null,
            neighborhood: 'Bairro não identificado',
            city: 'Cidade não identificada',
            state: 'Estado não identificado',
            zipcode: null,
            country: 'Brasil',
            formatted_address: `${latitude}, ${longitude}`,
            geocoding_source: 'mock_service',
            confidence: 'low'
          });
        } else {
          resolve({
            street: null,
            city: 'Localização fora do Brasil',
            country: 'Desconhecido',
            formatted_address: `${latitude}, ${longitude}`,
            geocoding_source: 'mock_service',
            confidence: 'very_low'
          });
        }
      }, 1000); // Simula latência da API
    });
  }

  /**
   * Valida se localização está próxima do local de trabalho
   * @param {Object} userLocation - Localização do usuário
   * @param {Object} workLocation - Localização do trabalho
   * @returns {Object} Resultado da validação
   */
  validateWorkLocation(userLocation, workLocation) {
    try {
      // Calcular distância entre pontos
      const distance = this.calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        workLocation.latitude,
        workLocation.longitude
      );

      // Determinar raio permitido (usar configuração ou padrão)
      const allowedRadius = workLocation.radius || this.defaultWorkRadius;

      // Verificar se está dentro da área
      const withinArea = distance <= allowedRadius;

      return {
        within_work_area: withinArea,
        distance_from_work: Math.round(distance),
        allowed_radius: allowedRadius,
        work_location: {
          name: workLocation.name || 'Local de Trabalho',
          coordinates: {
            latitude: workLocation.latitude,
            longitude: workLocation.longitude
          }
        },
        validation_timestamp: new Date().toISOString(),
        status: withinArea ? 'approved' : 'outside_area'
      };

    } catch (error) {
      console.error('❌ Erro na validação de local de trabalho:', error);
      return {
        within_work_area: false,
        error: error.message,
        status: 'validation_error'
      };
    }
  }

  /**
   * Calcula distância entre dois pontos usando fórmula de Haversine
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

    return R * c; // Distância em metros
  }

  /**
   * Gera hash de integridade dos dados de localização
   * @param {Object} geolocationData - Dados de geolocalização
   * @returns {string} Hash SHA-256
   */
  generateLocationHash(geolocationData) {
    const hashData = {
      latitude: geolocationData.coordinates.latitude,
      longitude: geolocationData.coordinates.longitude,
      accuracy: geolocationData.coordinates.accuracy,
      timestamp: geolocationData.timestamp
    };

    const dataString = JSON.stringify(hashData);
    return crypto.createHash('sha256').update(dataString).digest('hex');
  }

  /**
   * Valida integridade dos dados de geolocalização
   * @param {Object} geolocationData - Dados para validar
   * @returns {Object} Resultado da validação
   */
  validateGeolocationIntegrity(geolocationData) {
    try {
      if (!geolocationData.integrity_hash) {
        return {
          valid: false,
          error: 'Hash de integridade ausente'
        };
      }

      const calculatedHash = this.generateLocationHash(geolocationData);
      const storedHash = geolocationData.integrity_hash;
      const hashValid = calculatedHash === storedHash;

      return {
        valid: hashValid,
        calculated_hash: calculatedHash,
        stored_hash: storedHash,
        verification_time: new Date().toISOString()
      };

    } catch (error) {
      return {
        valid: false,
        error: `Erro na validação: ${error.message}`
      };
    }
  }

  /**
   * Gera relatório de geolocalização para auditoria
   * @param {Object} geolocationData - Dados de geolocalização
   * @returns {Object} Relatório detalhado
   */
  generateLocationReport(geolocationData) {
    const integrityCheck = this.validateGeolocationIntegrity(geolocationData);

    return {
      location_info: {
        coordinates: geolocationData.coordinates,
        quality: geolocationData.quality,
        source: geolocationData.source,
        timestamp: geolocationData.timestamp
      },
      address: geolocationData.address,
      work_validation: geolocationData.validation,
      integrity: {
        hash: geolocationData.integrity_hash,
        valid: integrityCheck.valid,
        verification: integrityCheck
      },
      metadata: {
        accuracy_assessment: this.assessLocationQuality(geolocationData.coordinates),
        coordinates_string: `${geolocationData.coordinates.latitude}, ${geolocationData.coordinates.longitude}`,
        maps_url: `https://maps.google.com/?q=${geolocationData.coordinates.latitude},${geolocationData.coordinates.longitude}`
      }
    };
  }
}

module.exports = new GeolocationService();
