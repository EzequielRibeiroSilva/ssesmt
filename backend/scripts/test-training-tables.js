const { sequelize, Training, TrainingDelivery, TrainingAlert, FunctionTraining } = require('../src/models');

async function testTrainingTables() {
  try {
    console.log('🔍 Testando tabelas de treinamento...');

    // 1. Verificar se as tabelas existem
    const tables = await sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('Trainings', 'TrainingDeliveries', 'TrainingAlerts', 'FunctionTrainings')
      ORDER BY table_name;
    `);

    console.log('📋 Tabelas encontradas:', tables[0].map(t => t.table_name));

    // 2. Verificar estrutura da tabela Trainings
    const trainingColumns = await sequelize.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'Trainings' 
      ORDER BY ordinal_position;
    `);

    console.log('🏗️ Estrutura da tabela Trainings:');
    trainingColumns[0].forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} ${col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`);
    });

    // 3. Testar criação de um treinamento de teste (se houver empresa)
    const companies = await sequelize.query('SELECT id FROM "Companies" LIMIT 1');
    
    if (companies[0].length > 0) {
      const companyId = companies[0][0].id;
      console.log(`🏢 Empresa encontrada: ${companyId}`);

      // Criar treinamento de teste
      const testTraining = await Training.create({
        name: 'Teste - Uso de EPI',
        description: 'Treinamento de teste para verificar funcionamento',
        category: 'EPI',
        defaultValidityMonths: 12,
        CompanyId: companyId,
        requiresCertificate: true,
        requiresSignature: true,
        normativeReference: 'NR-6'
      });

      console.log('✅ Treinamento de teste criado:', {
        id: testTraining.id,
        name: testTraining.name,
        category: testTraining.category
      });

      // Buscar o treinamento criado
      const foundTraining = await Training.findByPk(testTraining.id);
      console.log('🔍 Treinamento encontrado:', foundTraining ? 'SIM' : 'NÃO');

      // Limpar teste
      await testTraining.destroy();
      console.log('🗑️ Treinamento de teste removido');
    } else {
      console.log('⚠️ Nenhuma empresa encontrada para teste');
    }

    // 4. Verificar relacionamentos
    console.log('🔗 Testando relacionamentos...');
    
    // Verificar se os modelos estão carregados
    console.log('📦 Modelos carregados:');
    console.log(`  - Training: ${Training ? '✅' : '❌'}`);
    console.log(`  - TrainingDelivery: ${TrainingDelivery ? '✅' : '❌'}`);
    console.log(`  - TrainingAlert: ${TrainingAlert ? '✅' : '❌'}`);
    console.log(`  - FunctionTraining: ${FunctionTraining ? '✅' : '❌'}`);

    console.log('🎉 Teste concluído com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro no teste:', error.message);
    if (error.sql) {
      console.error('🔍 SQL:', error.sql);
    }
    throw error;
  } finally {
    await sequelize.close();
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  testTrainingTables()
    .then(() => {
      console.log('✅ Teste concluído');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro no teste:', error);
      process.exit(1);
    });
}

module.exports = testTrainingTables;
