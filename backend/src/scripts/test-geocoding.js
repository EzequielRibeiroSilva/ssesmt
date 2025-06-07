const geolocationService = require('../services/geolocationService');

/**
 * Script de teste para o sistema de geocoding
 * Testa coordenadas de Fortaleza para verificar se o Nominatim está funcionando
 */

async function testGeocodingSystem() {
  console.log('🧪 Iniciando testes do sistema de geocoding...\n');

  // Coordenadas de teste em Fortaleza
  const testCoordinates = [
    {
      name: 'Centro de Fortaleza',
      lat: -3.7327,
      lon: -38.5267
    },
    {
      name: 'Praia de Iracema',
      lat: -3.7183,
      lon: -38.5108
    },
    {
      name: 'Aeroporto de Fortaleza',
      lat: -3.7763,
      lon: -38.5326
    }
  ];

  let successCount = 0;
  let errorCount = 0;

  for (const coord of testCoordinates) {
    try {
      console.log(`📍 Testando: ${coord.name} (${coord.lat}, ${coord.lon})`);
      
      const startTime = Date.now();
      const result = await geolocationService.reverseGeocode(coord.lat, coord.lon);
      const duration = Date.now() - startTime;
      
      console.log(`⏱️  Tempo de resposta: ${duration}ms`);
      console.log(`🏠 Endereço: ${result.formatted_address}`);
      console.log(`🎯 Confiança: ${result.confidence}`);
      console.log(`📡 Fonte: ${result.geocoding_source}`);
      
      if (result.geocoding_source === 'nominatim' && !result.coordinates_only) {
        console.log('✅ Sucesso - Endereço obtido do Nominatim');
        successCount++;
      } else {
        console.log('⚠️  Fallback - Apenas coordenadas disponíveis');
        if (result.error) {
          console.log(`❌ Erro: ${result.error}`);
        }
      }
      
      console.log('─'.repeat(60));
      
    } catch (error) {
      console.error(`❌ Erro ao testar ${coord.name}:`, error.message);
      errorCount++;
      console.log('─'.repeat(60));
    }
  }

  // Resumo dos testes
  console.log('\n📊 RESUMO DOS TESTES:');
  console.log(`Total de testes: ${testCoordinates.length}`);
  console.log(`✅ Sucessos: ${successCount}`);
  console.log(`❌ Erros: ${errorCount}`);
  console.log(`⚠️  Fallbacks: ${testCoordinates.length - successCount - errorCount}`);
  
  const successRate = ((successCount / testCoordinates.length) * 100).toFixed(1);
  console.log(`📈 Taxa de sucesso: ${successRate}%`);

  if (successCount > 0) {
    console.log('\n🎉 Sistema de geocoding está funcionando!');
    console.log('✅ Pronto para uso em produção');
  } else {
    console.log('\n⚠️  Sistema de geocoding com problemas');
    console.log('🔧 Verifique conectividade e configurações');
  }
}

// Executar teste se chamado diretamente
if (require.main === module) {
  testGeocodingSystem()
    .then(() => {
      console.log('\n✅ Testes finalizados');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Testes falharam:', error);
      process.exit(1);
    });
}

module.exports = testGeocodingSystem;
