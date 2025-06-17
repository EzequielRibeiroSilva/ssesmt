const { sequelize, Function, Equipment, FunctionEquipment } = require('../src/models');

const checkFunctionEquipments = async () => {
  try {
    console.log('🔍 Conectando ao banco de dados...');
    await sequelize.authenticate();
    console.log('✅ Conexão estabelecida com sucesso.');

    console.log('\n📊 VERIFICANDO DADOS NA TABELA FunctionEquipments...\n');

    // 1. Contar total de registros na tabela FunctionEquipments
    const totalFunctionEquipments = await FunctionEquipment.count();
    console.log(`📈 Total de registros em FunctionEquipments: ${totalFunctionEquipments}`);

    // 2. Listar todas as funções
    const functions = await Function.findAll({
      attributes: ['id', 'name'],
      order: [['name', 'ASC']]
    });
    console.log(`📋 Total de funções: ${functions.length}`);

    // 3. Para cada função, verificar quantos EPIs estão vinculados
    console.log('\n🔗 CONTAGEM DE EPIs POR FUNÇÃO:\n');
    for (const func of functions) {
      const equipmentCount = await FunctionEquipment.count({
        where: { functionId: func.id }
      });
      
      const mandatoryCount = await FunctionEquipment.count({
        where: { 
          functionId: func.id,
          mandatory: true
        }
      });

      console.log(`📌 ${func.name}:`);
      console.log(`   - ID: ${func.id}`);
      console.log(`   - Total EPIs: ${equipmentCount}`);
      console.log(`   - EPIs obrigatórios: ${mandatoryCount}`);
      console.log('');
    }

    // 4. Listar alguns registros da tabela FunctionEquipments para debug
    console.log('\n🔍 PRIMEIROS 10 REGISTROS DA TABELA FunctionEquipments:\n');
    const sampleRecords = await FunctionEquipment.findAll({
      limit: 10,
      include: [
        {
          model: Function,
          as: 'function',
          attributes: ['name']
        },
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['description', 'ca']
        }
      ]
    });

    if (sampleRecords.length === 0) {
      console.log('❌ NENHUM REGISTRO ENCONTRADO na tabela FunctionEquipments!');
      console.log('🔧 Isso explica por que todas as funções mostram 0 EPIs.');
    } else {
      sampleRecords.forEach((record, index) => {
        console.log(`${index + 1}. Função: ${record.function?.name || 'N/A'}`);
        console.log(`   EPI: ${record.equipment?.description || 'N/A'} (CA: ${record.equipment?.ca || 'N/A'})`);
        console.log(`   Obrigatório: ${record.mandatory ? 'Sim' : 'Não'}`);
        console.log(`   Prioridade: ${record.priority}`);
        console.log('');
      });
    }

    // 5. Verificar se há EPIs cadastrados
    const totalEquipments = await Equipment.count();
    console.log(`🛡️ Total de EPIs cadastrados: ${totalEquipments}`);

    // 6. Verificar estrutura da tabela
    console.log('\n🏗️ ESTRUTURA DA TABELA FunctionEquipments:');
    const tableDescription = await sequelize.getQueryInterface().describeTable('FunctionEquipments');
    console.log(JSON.stringify(tableDescription, null, 2));

  } catch (error) {
    console.error('❌ Erro ao verificar dados:', error);
  } finally {
    await sequelize.close();
    console.log('\n🔚 Conexão fechada.');
  }
};

// Executar se chamado diretamente
if (require.main === module) {
  checkFunctionEquipments()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { checkFunctionEquipments };
