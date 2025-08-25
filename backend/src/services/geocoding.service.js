const axios = require('axios');
const { DigitalConfirmation } = require('../models');

class GeocodingService {
  constructor() {
    this.nominatimBaseUrl = process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org';
    this.requestDelay = 1000; // 1 segundo entre requisições para respeitar rate limit
    this.lastRequestTime = 0;
  }

  /**
   * Converte coordenadas em endereço amigável
   * @param {number} latitude 
   * @param {number} longitude 
   * @returns {Promise<string|null>}
   */
  async reverseGeocode(latitude, longitude) {
    try {
      // Rate limiting - aguardar 1 segundo entre requisições
      const now = Date.now();
      const timeSinceLastRequest = now - this.lastRequestTime;
      if (timeSinceLastRequest < this.requestDelay) {
        await new Promise(resolve => setTimeout(resolve, this.requestDelay - timeSinceLastRequest));
      }

      const url = `${this.nominatimBaseUrl}/reverse`;
      const params = {
        lat: latitude,
        lon: longitude,
        format: 'json',
        addressdetails: 1,
        zoom: 18,
        'accept-language': 'pt-BR,pt,en'
      };

      console.log(`🗺️ Geocodificando coordenadas: ${latitude}, ${longitude}`);

      const response = await axios.get(url, {
        params,
        timeout: 10000,
        headers: {
          'User-Agent': 'SSESMT-App/1.0 (contato@ssesmt.com)'
        }
      });

      this.lastRequestTime = Date.now();

      if (response.data && response.data.display_name) {
        const address = this.formatAddress(response.data);
        console.log(`✅ Endereço encontrado: ${address}`);
        return address;
      }

      console.log('⚠️ Nenhum endereço encontrado para as coordenadas');
      return null;

    } catch (error) {
      console.error('❌ Erro na geocodificação:', error.message);
      return null;
    }
  }

  /**
   * Formata o endereço retornado pela API em formato amigável
   * @param {Object} data - Dados da API Nominatim
   * @returns {string}
   */
  formatAddress(data) {
    const address = data.address || {};
    const parts = [];

    // Rua/Avenida
    if (address.road) {
      parts.push(address.road);
    } else if (address.pedestrian) {
      parts.push(address.pedestrian);
    }

    // Número
    if (address.house_number) {
      parts[parts.length - 1] += `, ${address.house_number}`;
    }

    // Bairro
    if (address.neighbourhood) {
      parts.push(address.neighbourhood);
    } else if (address.suburb) {
      parts.push(address.suburb);
    }

    // Cidade
    if (address.city) {
      parts.push(address.city);
    } else if (address.town) {
      parts.push(address.town);
    } else if (address.village) {
      parts.push(address.village);
    }

    // Estado
    if (address.state) {
      parts.push(address.state);
    }

    // Se não conseguiu montar endereço, usar display_name
    if (parts.length === 0) {
      return data.display_name;
    }

    return parts.join(', ');
  }

  /**
   * Processa geocodificação para uma confirmação digital
   * @param {string} confirmationId - ID da confirmação
   * @returns {Promise<boolean>}
   */
  async processConfirmationGeocoding(confirmationId) {
    try {
      const confirmation = await DigitalConfirmation.findByPk(confirmationId);
      
      if (!confirmation) {
        console.error(`❌ Confirmação ${confirmationId} não encontrada`);
        return false;
      }

      // Verificar se já foi processada
      if (confirmation.geocodingStatus === 'success') {
        console.log(`✅ Confirmação ${confirmationId} já possui geocodificação`);
        return true;
      }

      // Extrair coordenadas do confirmationData
      const coordinates = this.extractCoordinates(confirmation.confirmationData);
      
      if (!coordinates) {
        console.log(`⚠️ Confirmação ${confirmationId} não possui coordenadas válidas`);
        await confirmation.update({
          geocodingStatus: 'failed',
          geocodingDate: new Date()
        });
        return false;
      }

      // Processar geocodificação
      const address = await this.reverseGeocode(coordinates.latitude, coordinates.longitude);

      if (address) {
        await confirmation.update({
          geocodedAddress: address,
          geocodingStatus: 'success',
          geocodingDate: new Date()
        });
        console.log(`✅ Geocodificação processada para confirmação ${confirmationId}`);
        return true;
      } else {
        await confirmation.update({
          geocodingStatus: 'failed',
          geocodingDate: new Date()
        });
        console.log(`❌ Falha na geocodificação para confirmação ${confirmationId}`);
        return false;
      }

    } catch (error) {
      console.error(`❌ Erro ao processar geocodificação para confirmação ${confirmationId}:`, error);
      
      try {
        await DigitalConfirmation.update(
          {
            geocodingStatus: 'failed',
            geocodingDate: new Date()
          },
          { where: { id: confirmationId } }
        );
      } catch (updateError) {
        console.error('❌ Erro ao atualizar status de falha:', updateError);
      }
      
      return false;
    }
  }

  /**
   * Extrai coordenadas do campo confirmationData
   * @param {Object} confirmationData 
   * @returns {Object|null}
   */
  extractCoordinates(confirmationData) {
    if (!confirmationData) return null;

    // Verificar diferentes formatos possíveis
    if (confirmationData.geolocation) {
      const geo = confirmationData.geolocation;
      if (geo.latitude && geo.longitude) {
        return {
          latitude: parseFloat(geo.latitude),
          longitude: parseFloat(geo.longitude),
          accuracy: geo.accuracy || null
        };
      }
    }

    if (confirmationData.location) {
      const loc = confirmationData.location;
      if (loc.lat && loc.lng) {
        return {
          latitude: parseFloat(loc.lat),
          longitude: parseFloat(loc.lng),
          accuracy: loc.accuracy || null
        };
      }
    }

    // Formato direto
    if (confirmationData.latitude && confirmationData.longitude) {
      return {
        latitude: parseFloat(confirmationData.latitude),
        longitude: parseFloat(confirmationData.longitude),
        accuracy: confirmationData.accuracy || null
      };
    }

    return null;
  }

  /**
   * Gera URL do Google Maps para as coordenadas
   * @param {number} latitude 
   * @param {number} longitude 
   * @returns {string}
   */
  generateMapsUrl(latitude, longitude) {
    return `https://maps.google.com/?q=${latitude},${longitude}`;
  }

  /**
   * Processa geocodificação em lote para confirmações pendentes
   * @param {number} limit - Limite de confirmações a processar
   * @returns {Promise<Object>}
   */
  async processPendingGeocodings(limit = 10) {
    try {
      const pendingConfirmations = await DigitalConfirmation.findAll({
        where: {
          geocodingStatus: 'pending',
          status: 'confirmed' // Só processar confirmações já confirmadas
        },
        limit,
        order: [['confirmedAt', 'ASC']]
      });

      console.log(`🔄 Processando ${pendingConfirmations.length} geocodificações pendentes`);

      const results = {
        processed: 0,
        success: 0,
        failed: 0
      };

      for (const confirmation of pendingConfirmations) {
        const success = await this.processConfirmationGeocoding(confirmation.id);
        results.processed++;
        if (success) {
          results.success++;
        } else {
          results.failed++;
        }

        // Aguardar entre processamentos para respeitar rate limit
        if (results.processed < pendingConfirmations.length) {
          await new Promise(resolve => setTimeout(resolve, this.requestDelay));
        }
      }

      console.log(`✅ Geocodificação em lote concluída:`, results);
      return results;

    } catch (error) {
      console.error('❌ Erro no processamento em lote:', error);
      throw error;
    }
  }
}

module.exports = new GeocodingService();
