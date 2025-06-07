const crypto = require('crypto');
const axios = require('axios');

class GeolocationService {
  constructor() {
    // Configurações padrão
    this.defaultWorkRadius = 500; // metros
    this.maxAccuracyRadius = 100; // metros para considerar precisão boa
    this.geocodingTimeout = 10000; // 10 segundos para Nominatim

    // Configurações do Nominatim (usando variáveis de ambiente)
    this.nominatimBaseUrl = process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org';
    this.userAgent = process.env.NOMINATIM_USER_AGENT || 'SSESMT/1.0 (Sistema de Segurança e Saúde no Trabalho)';
    this.requestDelay = parseInt(process.env.GEOCODING_RATE_LIMIT) || 1000; // 1 segundo entre requisições
    this.lastRequestTime = 0;

    // Atualizar timeout se configurado
    if (process.env.GEOCODING_TIMEOUT) {
      this.geocodingTimeout = parseInt(process.env.GEOCODING_TIMEOUT);
    }

    // Cache temporário para evitar requisições duplicadas na mesma sessão
    this.geocodingCache = new Map();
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
   * Geocoding reverso usando OpenStreetMap Nominatim
   * @param {number} latitude - Latitude
   * @param {number} longitude - Longitude
   * @returns {Object} Dados do endereço
   */
  async reverseGeocode(latitude, longitude) {
    try {
      console.log(`🌍 Iniciando geocoding reverso para: ${latitude}, ${longitude}`);

      // Validar coordenadas
      if (!this.validateCoordinates(latitude, longitude)) {
        throw new Error('Coordenadas inválidas');
      }

      // Verificar cache temporário
      const cacheKey = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
      if (this.geocodingCache.has(cacheKey)) {
        console.log('📋 Usando endereço do cache temporário');
        return this.geocodingCache.get(cacheKey);
      }

      // Respeitar rate limiting do Nominatim
      await this.respectRateLimit();

      // Fazer requisição para Nominatim
      const addressData = await this.callNominatimAPI(latitude, longitude);

      // Processar e normalizar dados
      const processedAddress = this.processNominatimResponse(addressData, latitude, longitude);

      // Armazenar no cache temporário
      this.geocodingCache.set(cacheKey, processedAddress);

      console.log('✅ Geocoding concluído:', {
        formatted_address: processedAddress.formatted_address,
        confidence: processedAddress.confidence,
        source: processedAddress.geocoding_source
      });

      return processedAddress;

    } catch (error) {
      console.error('❌ Erro no geocoding reverso:', error.message);

      // Retornar fallback com coordenadas
      return this.createFallbackAddress(latitude, longitude, error.message);
    }
  }

  /**
   * Valida coordenadas básicas
   * @param {number} latitude - Latitude
   * @param {number} longitude - Longitude
   * @returns {boolean} Se as coordenadas são válidas
   */
  validateCoordinates(latitude, longitude) {
    return (
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      latitude >= -90 && latitude <= 90 &&
      longitude >= -180 && longitude <= 180 &&
      !isNaN(latitude) && !isNaN(longitude)
    );
  }

  /**
   * Respeita o rate limiting do Nominatim (1 req/segundo)
   */
  async respectRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;

    if (timeSinceLastRequest < this.requestDelay) {
      const waitTime = this.requestDelay - timeSinceLastRequest;
      console.log(`⏳ Aguardando ${waitTime}ms para respeitar rate limit...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    this.lastRequestTime = Date.now();
  }

  /**
   * Faz chamada para a API do Nominatim
   * @param {number} latitude - Latitude
   * @param {number} longitude - Longitude
   * @returns {Object} Resposta da API
   */
  async callNominatimAPI(latitude, longitude) {
    const url = `${this.nominatimBaseUrl}/reverse`;
    const params = {
      lat: latitude,
      lon: longitude,
      format: 'json',
      addressdetails: 1,
      extratags: 1,
      namedetails: 1,
      zoom: 18, // Máximo detalhamento
      'accept-language': 'pt-BR,pt,en'
    };

    const config = {
      timeout: this.geocodingTimeout,
      headers: {
        'User-Agent': this.userAgent,
        'Accept': 'application/json',
        'Accept-Language': 'pt-BR,pt,en'
      },
      params
    };

    console.log(`🌐 Fazendo requisição para Nominatim: ${url}`);
    const response = await axios.get(url, config);

    if (!response.data) {
      throw new Error('Resposta vazia da API Nominatim');
    }

    return response.data;
  }

  /**
   * Processa resposta do Nominatim e normaliza para formato brasileiro
   * @param {Object} nominatimData - Dados retornados pelo Nominatim
   * @param {number} latitude - Latitude original
   * @param {number} longitude - Longitude original
   * @returns {Object} Endereço processado
   */
  processNominatimResponse(nominatimData, latitude, longitude) {
    const address = nominatimData.address || {};

    // Extrair componentes do endereço brasileiro
    const street = this.extractStreet(address);
    const houseNumber = address.house_number || null;
    const neighborhood = this.extractNeighborhood(address);
    const city = this.extractCity(address);
    const state = this.extractState(address);
    const postcode = address.postcode || null;
    const country = address.country || 'Brasil';

    // Montar endereço formatado
    const formattedAddress = this.buildFormattedAddress({
      street,
      houseNumber,
      neighborhood,
      city,
      state,
      postcode
    });

    // Avaliar confiança baseada na qualidade dos dados
    const confidence = this.assessGeocodingConfidence(nominatimData, address);

    return {
      street: street,
      house_number: houseNumber,
      neighborhood: neighborhood,
      city: city,
      state: state,
      postcode: postcode,
      country: country,
      formatted_address: formattedAddress,
      geocoding_source: 'nominatim',
      confidence: confidence,
      raw_data: nominatimData, // Para debug e análise
      coordinates_verified: {
        latitude: parseFloat(nominatimData.lat),
        longitude: parseFloat(nominatimData.lon),
        matches_input: this.coordinatesMatch(
          latitude, longitude,
          parseFloat(nominatimData.lat), parseFloat(nominatimData.lon)
        )
      }
    };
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
   * Extrai nome da rua dos dados do Nominatim
   * @param {Object} address - Dados de endereço do Nominatim
   * @returns {string|null} Nome da rua
   */
  extractStreet(address) {
    return address.road ||
           address.pedestrian ||
           address.footway ||
           address.path ||
           address.cycleway ||
           null;
  }

  /**
   * Extrai bairro dos dados do Nominatim
   * @param {Object} address - Dados de endereço do Nominatim
   * @returns {string|null} Nome do bairro
   */
  extractNeighborhood(address) {
    return address.neighbourhood ||
           address.suburb ||
           address.quarter ||
           address.city_district ||
           address.district ||
           null;
  }

  /**
   * Extrai cidade dos dados do Nominatim
   * @param {Object} address - Dados de endereço do Nominatim
   * @returns {string|null} Nome da cidade
   */
  extractCity(address) {
    return address.city ||
           address.town ||
           address.village ||
           address.municipality ||
           null;
  }

  /**
   * Extrai estado dos dados do Nominatim
   * @param {Object} address - Dados de endereço do Nominatim
   * @returns {string|null} Nome do estado
   */
  extractState(address) {
    return address.state ||
           address.province ||
           address.region ||
           null;
  }

  /**
   * Monta endereço formatado no padrão brasileiro
   * @param {Object} components - Componentes do endereço
   * @returns {string} Endereço formatado
   */
  buildFormattedAddress({ street, houseNumber, neighborhood, city, state, postcode }) {
    const parts = [];

    // Rua e número
    if (street) {
      if (houseNumber) {
        parts.push(`${street}, ${houseNumber}`);
      } else {
        parts.push(street);
      }
    }

    // Bairro
    if (neighborhood) {
      parts.push(neighborhood);
    }

    // Cidade e estado
    if (city && state) {
      parts.push(`${city} - ${state}`);
    } else if (city) {
      parts.push(city);
    }

    // CEP
    if (postcode) {
      parts.push(postcode);
    }

    return parts.length > 0 ? parts.join(', ') : 'Endereço não identificado';
  }

  /**
   * Avalia confiança do geocoding baseado na qualidade dos dados
   * @param {Object} nominatimData - Dados completos do Nominatim
   * @param {Object} address - Componentes do endereço
   * @returns {string} Nível de confiança
   */
  assessGeocodingConfidence(nominatimData, address) {
    let score = 0;

    // Verificar presença de componentes importantes
    if (address.road) score += 25;
    if (address.house_number) score += 20;
    if (address.neighbourhood || address.suburb) score += 15;
    if (address.city) score += 20;
    if (address.state) score += 10;
    if (address.postcode) score += 10;

    // Verificar qualidade da resposta do Nominatim
    if (nominatimData.importance && nominatimData.importance > 0.5) score += 10;
    if (nominatimData.place_rank && nominatimData.place_rank <= 30) score += 5;

    // Determinar nível de confiança
    if (score >= 80) return 'high';
    if (score >= 60) return 'medium';
    if (score >= 40) return 'low';
    return 'very_low';
  }

  /**
   * Verifica se coordenadas retornadas coincidem com as enviadas
   * @param {number} inputLat - Latitude enviada
   * @param {number} inputLon - Longitude enviada
   * @param {number} returnedLat - Latitude retornada
   * @param {number} returnedLon - Longitude retornada
   * @returns {boolean} Se as coordenadas coincidem
   */
  coordinatesMatch(inputLat, inputLon, returnedLat, returnedLon) {
    const tolerance = 0.001; // ~100 metros de tolerância
    return (
      Math.abs(inputLat - returnedLat) <= tolerance &&
      Math.abs(inputLon - returnedLon) <= tolerance
    );
  }

  /**
   * Cria endereço de fallback quando geocoding falha
   * @param {number} latitude - Latitude
   * @param {number} longitude - Longitude
   * @param {string} error - Mensagem de erro
   * @returns {Object} Endereço de fallback
   */
  createFallbackAddress(latitude, longitude, error) {
    return {
      street: null,
      house_number: null,
      neighborhood: null,
      city: 'Localização não identificada',
      state: null,
      postcode: null,
      country: 'Brasil',
      formatted_address: `Coordenadas: ${latitude}, ${longitude}`,
      geocoding_source: 'fallback',
      confidence: 'none',
      error: error,
      coordinates_only: true
    };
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
