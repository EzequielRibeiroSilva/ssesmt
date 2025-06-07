const { EnhancedSignature } = require('../models');
const geolocationService = require('../services/geolocationService');

/**
 * Script para migrar assinaturas existentes com novo sistema de geocoding
 * Reprocessa coordenadas existentes para obter endereços reais via Nominatim
 */

class GeocodingMigration {
  constructor() {
    this.processedCount = 0;
    this.errorCount = 0;
    this.skippedCount = 0;
    this.totalCount = 0;
  }

  async run() {
    try {
      console.log('🌍 Iniciando migração de geocoding...');
      
      // Buscar todas as assinaturas com dados de geolocalização
      const signatures = await EnhancedSignature.findAll({
        where: {
          geolocationData: {
            [require('sequelize').Op.ne]: null
          }
        },
        order: [['createdAt', 'DESC']]
      });

      this.totalCount = signatures.length;
      console.log(`📊 Encontradas ${this.totalCount} assinaturas com dados de geolocalização`);

      if (this.totalCount === 0) {
        console.log('✅ Nenhuma assinatura para processar');
        return;
      }

      // Processar em lotes para respeitar rate limiting
      const batchSize = 10;
      for (let i = 0; i < signatures.length; i += batchSize) {
        const batch = signatures.slice(i, i + batchSize);
        await this.processBatch(batch, i + 1);
        
        // Pausa entre lotes para respeitar rate limiting
        if (i + batchSize < signatures.length) {
          console.log('⏳ Aguardando 10 segundos antes do próximo lote...');
          await this.sleep(10000);
        }
      }

      this.printSummary();

    } catch (error) {
      console.error('❌ Erro na migração:', error);
      throw error;
    }
  }

  async processBatch(signatures, startIndex) {
    console.log(`\n📦 Processando lote ${Math.ceil(startIndex / 10)} (assinaturas ${startIndex}-${startIndex + signatures.length - 1})`);
    
    for (const signature of signatures) {
      await this.processSignature(signature);
    }
  }

  async processSignature(signature) {
    try {
      const geoData = signature.geolocationData;
      
      // Verificar se já tem endereço do Nominatim
      if (geoData?.address?.geocoding_source === 'nominatim') {
        console.log(`⏭️  Assinatura ${signature.id.substring(0, 8)} já tem endereço Nominatim`);
        this.skippedCount++;
        return;
      }

      // Verificar se tem coordenadas válidas
      if (!geoData?.coordinates?.latitude || !geoData?.coordinates?.longitude) {
        console.log(`⚠️  Assinatura ${signature.id.substring(0, 8)} sem coordenadas válidas`);
        this.skippedCount++;
        return;
      }

      const { latitude, longitude } = geoData.coordinates;
      console.log(`🌍 Processando ${signature.id.substring(0, 8)}: ${latitude}, ${longitude}`);

      // Fazer geocoding reverso
      const newAddress = await geolocationService.reverseGeocode(latitude, longitude);
      
      // Atualizar dados de geolocalização
      const updatedGeoData = {
        ...geoData,
        address: newAddress
      };

      // Salvar no banco
      await signature.update({
        geolocationData: updatedGeoData
      });

      if (newAddress.geocoding_source === 'nominatim' && !newAddress.coordinates_only) {
        console.log(`✅ Endereço obtido: ${newAddress.formatted_address}`);
      } else {
        console.log(`⚠️  Fallback usado: ${newAddress.error || 'Endereço não encontrado'}`);
      }

      this.processedCount++;

    } catch (error) {
      console.error(`❌ Erro ao processar assinatura ${signature.id}:`, error.message);
      this.errorCount++;
    }
  }

  printSummary() {
    console.log('\n📊 RESUMO DA MIGRAÇÃO:');
    console.log(`Total de assinaturas: ${this.totalCount}`);
    console.log(`✅ Processadas com sucesso: ${this.processedCount}`);
    console.log(`⏭️  Ignoradas (já tinham endereço): ${this.skippedCount}`);
    console.log(`❌ Erros: ${this.errorCount}`);
    
    const successRate = ((this.processedCount / this.totalCount) * 100).toFixed(1);
    console.log(`📈 Taxa de sucesso: ${successRate}%`);
    
    if (this.errorCount > 0) {
      console.log('\n⚠️  Algumas assinaturas tiveram erros. Verifique os logs acima.');
    } else {
      console.log('\n🎉 Migração concluída com sucesso!');
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Executar migração se chamado diretamente
if (require.main === module) {
  const migration = new GeocodingMigration();
  
  migration.run()
    .then(() => {
      console.log('✅ Migração finalizada');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Migração falhou:', error);
      process.exit(1);
    });
}

module.exports = GeocodingMigration;
