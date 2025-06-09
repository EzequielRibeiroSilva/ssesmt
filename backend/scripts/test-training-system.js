const { 
  sequelize, 
  Training, 
  TrainingDelivery, 
  TrainingAlert, 
  Employee, 
  Company, 
  User 
} = require('../src/models');

async function testTrainingSystem() {
  try {
    console.log('🧪 Testando sistema completo de treinamentos...');

    // 1. Buscar dados existentes para teste
    const company = await Company.findOne({
      include: [{ model: User, as: 'User' }]
    });
    
    if (!company) {
      console.log('❌ Nenhuma empresa encontrada para teste');
      return;
    }

    console.log(`🏢 Empresa encontrada: ${company.name}`);

    const employee = await Employee.findOne({
      where: { CompanyId: company.id }
    });

    if (!employee) {
      console.log('❌ Nenhum funcionário encontrado para teste');
      return;
    }

    console.log(`👤 Funcionário encontrado: ${employee.name}`);

    // 2. Criar treinamento de teste
    console.log('\n📚 Criando treinamento de teste...');
    const training = await Training.create({
      name: 'Teste - Uso Seguro de EPIs',
      description: 'Treinamento de teste para validação do sistema',
      category: 'EPI',
      defaultValidityMonths: 12,
      CompanyId: company.id,
      requiresCertificate: true,
      requiresSignature: true,
      normativeReference: 'NR-6'
    });

    console.log(`✅ Treinamento criado: ${training.name} (ID: ${training.id})`);

    // 3. Registrar realização de treinamento
    console.log('\n📝 Registrando realização de treinamento...');
    const trainingDate = new Date();
    trainingDate.setDate(trainingDate.getDate() - 30); // 30 dias atrás

    const expirationDate = new Date(trainingDate);
    expirationDate.setMonth(expirationDate.getMonth() + training.defaultValidityMonths);

    const nextTrainingDate = new Date(expirationDate);
    nextTrainingDate.setDate(nextTrainingDate.getDate() - 30);

    const delivery = await TrainingDelivery.create({
      EmployeeId: employee.id,
      TrainingId: training.id,
      trainingDate,
      instructorName: 'João Silva - Instrutor Teste',
      instructorEntity: 'Empresa de Treinamentos LTDA',
      validityMonths: training.defaultValidityMonths,
      expirationDate,
      nextTrainingDate,
      employeeSignature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      employeeConfirmation: true,
      confirmationDate: new Date(),
      status: 'ativo',
      registeredBy: company.User.id,
      notes: 'Treinamento realizado com sucesso - Teste automatizado'
    });

    console.log(`✅ Realização registrada: ID ${delivery.id}`);
    console.log(`   - Data do treinamento: ${trainingDate.toLocaleDateString('pt-BR')}`);
    console.log(`   - Data de vencimento: ${expirationDate.toLocaleDateString('pt-BR')}`);

    // 4. Buscar realizações por funcionário
    console.log('\n🔍 Buscando realizações por funcionário...');
    const employeeDeliveries = await TrainingDelivery.findAll({
      where: { EmployeeId: employee.id },
      include: [
        {
          model: Training,
          as: 'training',
          attributes: ['name', 'category']
        }
      ]
    });

    console.log(`📋 Encontradas ${employeeDeliveries.length} realizações para ${employee.name}:`);
    employeeDeliveries.forEach((del, index) => {
      console.log(`   ${index + 1}. ${del.training.name} - ${del.trainingDate.toLocaleDateString('pt-BR')}`);
    });

    // 5. Criar alerta de teste
    console.log('\n🔔 Criando alerta de teste...');
    
    // Criar uma realização que vence em 5 dias para testar alertas
    const soonExpiringDate = new Date();
    soonExpiringDate.setDate(soonExpiringDate.getDate() + 5);

    const testDelivery = await TrainingDelivery.create({
      EmployeeId: employee.id,
      TrainingId: training.id,
      trainingDate: new Date(Date.now() - (11 * 30 * 24 * 60 * 60 * 1000)), // 11 meses atrás
      instructorName: 'Maria Santos - Instrutora',
      instructorEntity: 'Centro de Treinamentos',
      validityMonths: 12,
      expirationDate: soonExpiringDate,
      nextTrainingDate: new Date(),
      employeeConfirmation: true,
      confirmationDate: new Date(),
      status: 'ativo',
      registeredBy: company.User.id,
      notes: 'Treinamento para teste de alertas'
    });

    const alert = await TrainingAlert.create({
      EmployeeId: employee.id,
      TrainingDeliveryId: testDelivery.id,
      type: 'renewal',
      dueDate: soonExpiringDate,
      message: `🔔 URGENTE: O treinamento "${training.name}" do funcionário ${employee.name} vence em 5 dias. Agendar reciclagem.`,
      priority: 'high',
      daysUntilDue: 5,
      status: 'pending'
    });

    console.log(`✅ Alerta criado: ID ${alert.id} (Prioridade: ${alert.priority})`);

    // 6. Buscar alertas pendentes
    console.log('\n📢 Buscando alertas pendentes...');
    const pendingAlerts = await TrainingAlert.findAll({
      where: { status: 'pending' },
      include: [
        {
          model: Employee,
          as: 'employee',
          where: { CompanyId: company.id },
          attributes: ['name', 'matricula']
        },
        {
          model: TrainingDelivery,
          as: 'trainingDelivery',
          include: [
            {
              model: Training,
              as: 'training',
              attributes: ['name', 'category']
            }
          ]
        }
      ]
    });

    console.log(`🚨 Encontrados ${pendingAlerts.length} alertas pendentes:`);
    pendingAlerts.forEach((alert, index) => {
      console.log(`   ${index + 1}. ${alert.priority.toUpperCase()}: ${alert.message}`);
    });

    // 7. Testar atualização de realização
    console.log('\n✏️ Testando atualização de realização...');
    await delivery.update({
      notes: delivery.notes + '\n\n[ATUALIZADO] Teste de atualização realizado com sucesso'
    });

    console.log('✅ Realização atualizada com sucesso');

    // 8. Estatísticas finais
    console.log('\n📊 Estatísticas do teste:');
    
    const totalTrainings = await Training.count({
      where: { CompanyId: company.id }
    });
    
    const totalDeliveries = await TrainingDelivery.count({
      include: [
        {
          model: Employee,
          as: 'employee',
          where: { CompanyId: company.id }
        }
      ]
    });
    
    const totalAlerts = await TrainingAlert.count({
      include: [
        {
          model: Employee,
          as: 'employee',
          where: { CompanyId: company.id }
        }
      ]
    });

    console.log(`   - Treinamentos cadastrados: ${totalTrainings}`);
    console.log(`   - Realizações registradas: ${totalDeliveries}`);
    console.log(`   - Alertas criados: ${totalAlerts}`);

    // 9. Limpeza (opcional - comentado para manter dados de teste)
    console.log('\n🧹 Limpeza dos dados de teste...');
    
    // Remover alertas de teste
    await TrainingAlert.destroy({
      where: { TrainingDeliveryId: [delivery.id, testDelivery.id] }
    });
    
    // Remover realizações de teste
    await TrainingDelivery.destroy({
      where: { id: [delivery.id, testDelivery.id] }
    });
    
    // Remover treinamento de teste
    await training.destroy();
    
    console.log('✅ Dados de teste removidos');

    console.log('\n🎉 Teste do sistema de treinamentos concluído com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro no teste:', error);
    throw error;
  } finally {
    await sequelize.close();
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  testTrainingSystem()
    .then(() => {
      console.log('✅ Teste concluído');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro no teste:', error);
      process.exit(1);
    });
}

module.exports = testTrainingSystem;
