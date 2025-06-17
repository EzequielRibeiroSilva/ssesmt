const { sequelize, Function, Equipment, FunctionEquipment } = require('../src/models');

const debugFunctionIds = async () => {
  try {
    console.log('🔍 Conectando ao banco de dados...');
    await sequelize.authenticate();
    console.log('✅ Conexão estabelecida com sucesso.');

    console.log('\n🆔 COMPARANDO IDs DAS FUNÇÕES:\n');

    // Buscar todas as funções com seus EPIs
    const functions = await Function.findAll({
      attributes: ['id', 'name'],
      order: [['name', 'ASC']]
    });

    console.log('📋 FUNÇÕES E SEUS IDs NO BANCO:\n');
    
    for (const func of functions) {
      const equipmentCount = await FunctionEquipment.count({
        where: { functionId: func.id }
      });
      
      console.log(`📌 ${func.name}:`);
      console.log(`   - ID: ${func.id}`);
      console.log(`   - EPIs: ${equipmentCount}`);
      
      // Se tem EPIs, mostrar quais são
      if (equipmentCount > 0) {
        const equipments = await FunctionEquipment.findAll({
          where: { functionId: func.id },
          include: [
            {
              model: Equipment,
              as: 'equipment',
              attributes: ['description', 'ca']
            }
          ]
        });
        
        console.log(`   - EPIs vinculados:`);
        equipments.forEach(eq => {
          console.log(`     * ${eq.equipment.description} (CA: ${eq.equipment.ca})`);
        });
      }
      console.log('');
    }

    // Verificar se há funções duplicadas por nome
    console.log('\n🔍 VERIFICANDO FUNÇÕES DUPLICADAS:\n');
    const functionNames = await sequelize.query(`
      SELECT name, COUNT(*) as count 
      FROM "Functions" 
      GROUP BY name 
      HAVING COUNT(*) > 1
    `, { type: sequelize.QueryTypes.SELECT });

    if (functionNames.length > 0) {
      console.log('⚠️ FUNÇÕES DUPLICADAS ENCONTRADAS:');
      functionNames.forEach(fn => {
        console.log(`   - ${fn.name}: ${fn.count} registros`);
      });
      
      // Mostrar detalhes das funções duplicadas
      for (const fn of functionNames) {
        const duplicates = await Function.findAll({
          where: { name: fn.name },
          attributes: ['id', 'name', 'createdAt']
        });
        
        console.log(`\n   📋 Detalhes de "${fn.name}":`);
        duplicates.forEach((dup, index) => {
          console.log(`     ${index + 1}. ID: ${dup.id} | Criado: ${dup.createdAt}`);
        });
      }
    } else {
      console.log('✅ Nenhuma função duplicada encontrada.');
    }

  } catch (error) {
    console.error('❌ Erro ao verificar dados:', error);
  } finally {
    await sequelize.close();
    console.log('\n🔚 Conexão fechada.');
  }
};

// Executar se chamado diretamente
if (require.main === module) {
  debugFunctionIds()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { debugFunctionIds };
