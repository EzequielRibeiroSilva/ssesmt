const { sequelize, EquipmentDelivery } = require('./src/models');

async function fixSignatureColumn() {
  try {
    console.log('🔧 Iniciando correção da coluna signature...');
    
    // Método 1: Tentar via SQL direto
    try {
      await sequelize.query(`
        ALTER TABLE "EquipmentDeliveries" 
        ALTER COLUMN signature DROP NOT NULL
      `);
      console.log('✅ Método 1: Restrição NOT NULL removida via SQL');
    } catch (error) {
      console.log('⚠️ Método 1 falhou:', error.message);
    }
    
    // Método 2: Sincronização forçada do modelo
    try {
      await EquipmentDelivery.sync({ alter: true });
      console.log('✅ Método 2: Modelo sincronizado com alter: true');
    } catch (error) {
      console.log('⚠️ Método 2 falhou:', error.message);
    }
    
    // Método 3: Verificar e atualizar registros existentes
    try {
      const [updateResult] = await sequelize.query(`
        UPDATE "EquipmentDeliveries" 
        SET signature = NULL 
        WHERE signature = 'CONFIRMACAO_EMAIL'
      `);
      console.log(`✅ Método 3: ${updateResult.rowCount || 0} registros atualizados`);
    } catch (error) {
      console.log('⚠️ Método 3 falhou:', error.message);
    }
    
    // Verificar estado final
    try {
      const [results] = await sequelize.query(`
        SELECT 
          column_name,
          is_nullable,
          data_type,
          column_default
        FROM information_schema.columns 
        WHERE table_name = 'EquipmentDeliveries' 
        AND column_name = 'signature'
      `);
      
      console.log('📊 Estado final da coluna signature:', results[0]);
    } catch (error) {
      console.log('⚠️ Não foi possível verificar estado final:', error.message);
    }
    
    // Teste de criação
    try {
      console.log('🧪 Testando criação de registro com signature null...');
      
      // Buscar um funcionário e equipamento para teste
      const { Employee, Equipment } = require('./src/models');
      const employee = await Employee.findOne();
      const equipment = await Equipment.findOne();
      
      if (employee && equipment) {
        const testDelivery = await EquipmentDelivery.create({
          EmployeeId: employee.id,
          EquipmentId: equipment.id,
          deliveryDate: new Date(),
          quantity: 1,
          signature: null, // Testando valor null
          deliveryType: 'entrega',
          registeredBy: employee.id,
          status: 'pendente'
        });
        
        console.log('✅ Teste bem-sucedido! Registro criado com ID:', testDelivery.id);
        
        // Remover o registro de teste
        await testDelivery.destroy();
        console.log('🧹 Registro de teste removido');
      } else {
        console.log('⚠️ Não foi possível fazer teste - faltam dados de funcionário ou equipamento');
      }
    } catch (error) {
      console.log('❌ Teste falhou:', error.message);
    }
    
    await sequelize.close();
    console.log('🎉 Processo de correção concluído!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
    process.exit(1);
  }
}

fixSignatureColumn();
