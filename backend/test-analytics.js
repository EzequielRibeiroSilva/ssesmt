const analyticsService = require('./src/services/analyticsService');

async function testAnalytics() {
  try {
    console.log('🧪 Testando serviço de analytics...');
    
    // Simular um companyId fictício (UUID válido)
    const companyId = '550e8400-e29b-41d4-a716-446655440000';
    const unitId = null;
    const period = 30;
    
    console.log('\n📊 Testando métricas de confirmação...');
    const metrics = await analyticsService.getConfirmationMetrics(companyId, unitId, period);
    console.log('Métricas:', JSON.stringify(metrics, null, 2));
    
    console.log('\n📈 Testando tendências...');
    const trends = await analyticsService.getConfirmationTrends(companyId, unitId, period);
    console.log('Tendências (primeiros 3):', JSON.stringify(trends.slice(0, 3), null, 2));
    
    console.log('\n📊 Testando dashboard consolidado...');
    const dashboard = await analyticsService.getDashboardAnalytics(companyId, unitId, period);
    console.log('Dashboard:', JSON.stringify(dashboard, null, 2));
    
    console.log('\n📊 Testando exportação Excel...');
    const exportService = require('./src/services/exportService');
    const exportResult = await exportService.exportToExcel(companyId, unitId, period);
    console.log('Exportação Excel:', exportResult);

    console.log('\n📊 Testando exportação CSV...');
    const csvResult = await exportService.exportToCSV(companyId, unitId, period);
    console.log('Exportação CSV:', csvResult);

    console.log('\n✅ Teste concluído com sucesso!');
  } catch (error) {
    console.error('❌ Erro no teste:', error);
  }
}

testAnalytics();
