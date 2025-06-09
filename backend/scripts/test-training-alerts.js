const { 
  sequelize, 
  Training, 
  TrainingDelivery, 
  TrainingAlert, 
  Employee, 
  Company, 
  User 
} = require('../src/models');
const TrainingAlertService = require('../src/services/trainingAlertService');

async function testTrainingAlerts() {
  try {
    console.log('🔔 Testando sistema de alertas de treinamento...');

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
      name: 'Teste Alertas - Segurança no Trabalho',
      description: 'Treinamento de teste para validação de alertas',
      category: 'SEGURANCA',
      defaultValidityMonths: 12,
      CompanyId: company.id,
      requiresCertificate: true,
      requiresSignature: true,
      normativeReference: 'NR-1'
    });

    console.log(`✅ Treinamento criado: ${training.name} (ID: ${training.id})`);

    // 3. Criar realizações de treinamento com diferentes vencimentos
    console.log('\n📝 Criando realizações de treinamento para teste...');

    // Realização vencida (há 5 dias)
    const expiredDate = new Date();
    expiredDate.setDate(expiredDate.getDate() - 5);
    
    const expiredTrainingDate = new Date();
    expiredTrainingDate.setMonth(expiredTrainingDate.getMonth() - 12);
    expiredTrainingDate.setDate(expiredTrainingDate.getDate() - 5);

    const expiredDelivery = await TrainingDelivery.create({
      EmployeeId: employee.id,
      TrainingId: training.id,
      trainingDate: expiredTrainingDate,
      instructorName: 'João Silva - Instrutor',
      instructorEntity: 'Centro de Treinamentos',
      validityMonths: 12,
      expirationDate: expiredDate,
      nextTrainingDate: new Date(expiredDate.getTime() - 30 * 24 * 60 * 60 * 1000),
      employeeConfirmation: true,
      confirmationDate: expiredTrainingDate,
      status: 'ativo',
      registeredBy: company.User.id,
      notes: 'Treinamento vencido para teste de alertas'
    });

    // Realização vencendo em 3 dias (crítico)
    const criticalDate = new Date();
    criticalDate.setDate(criticalDate.getDate() + 3);
    
    const criticalTrainingDate = new Date();
    criticalTrainingDate.setMonth(criticalTrainingDate.getMonth() - 12);
    criticalTrainingDate.setDate(criticalTrainingDate.getDate() + 3);

    const criticalDelivery = await TrainingDelivery.create({
      EmployeeId: employee.id,
      TrainingId: training.id,
      trainingDate: criticalTrainingDate,
      instructorName: 'Maria Santos - Instrutora',
      instructorEntity: 'Instituto de Segurança',
      validityMonths: 12,
      expirationDate: criticalDate,
      nextTrainingDate: new Date(criticalDate.getTime() - 30 * 24 * 60 * 60 * 1000),
      employeeConfirmation: true,
      confirmationDate: criticalTrainingDate,
      status: 'ativo',
      registeredBy: company.User.id,
      notes: 'Treinamento crítico para teste de alertas'
    });

    // Realização vencendo em 15 dias (médio)
    const mediumDate = new Date();
    mediumDate.setDate(mediumDate.getDate() + 15);
    
    const mediumTrainingDate = new Date();
    mediumTrainingDate.setMonth(mediumTrainingDate.getMonth() - 12);
    mediumTrainingDate.setDate(mediumTrainingDate.getDate() + 15);

    const mediumDelivery = await TrainingDelivery.create({
      EmployeeId: employee.id,
      TrainingId: training.id,
      trainingDate: mediumTrainingDate,
      instructorName: 'Carlos Oliveira - Instrutor',
      instructorEntity: 'Academia de Segurança',
      validityMonths: 12,
      expirationDate: mediumDate,
      nextTrainingDate: new Date(mediumDate.getTime() - 30 * 24 * 60 * 60 * 1000),
      employeeConfirmation: true,
      confirmationDate: mediumTrainingDate,
      status: 'ativo',
      registeredBy: company.User.id,
      notes: 'Treinamento médio para teste de alertas'
    });

    console.log(`✅ Realizações criadas:`);
    console.log(`   - Vencida: ${expiredDate.toLocaleDateString('pt-BR')}`);
    console.log(`   - Crítica: ${criticalDate.toLocaleDateString('pt-BR')}`);
    console.log(`   - Média: ${mediumDate.toLocaleDateString('pt-BR')}`);

    // 4. Gerar alertas usando o serviço
    console.log('\n🔔 Gerando alertas automaticamente...');
    const alertResult = await TrainingAlertService.generateTrainingAlerts();

    console.log(`✅ Alertas gerados:`);
    console.log(`   - Criados: ${alertResult.created}`);
    console.log(`   - Atualizados: ${alertResult.updated}`);
    console.log(`   - Resolvidos: ${alertResult.resolved}`);

    // 5. Buscar alertas criados
    console.log('\n📢 Buscando alertas criados...');
    const alerts = await TrainingAlert.findAll({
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
      ],
      order: [['dueDate', 'ASC']]
    });

    console.log(`🚨 Encontrados ${alerts.length} alertas:`);
    alerts.forEach((alert, index) => {
      const daysUntilDue = Math.ceil((alert.dueDate - new Date()) / (1000 * 60 * 60 * 24));
      console.log(`   ${index + 1}. ${alert.priority.toUpperCase()}: ${alert.employee.name} - ${alert.trainingDelivery.training.name}`);
      console.log(`      Vence em: ${daysUntilDue} dias (${alert.dueDate.toLocaleDateString('pt-BR')})`);
    });

    // 6. Testar estatísticas
    console.log('\n📊 Testando estatísticas...');
    const stats = await TrainingAlertService.getTrainingAlertStats(company.id);
    
    console.log(`📈 Estatísticas de alertas:`);
    console.log(`   - Críticos: ${stats.critical}`);
    console.log(`   - Altos: ${stats.high}`);
    console.log(`   - Médios: ${stats.medium}`);
    console.log(`   - Baixos: ${stats.low}`);
    console.log(`   - Total: ${stats.total}`);

    // 7. Limpeza dos dados de teste
    console.log('\n🧹 Limpeza dos dados de teste...');
    
    // Remover alertas
    await TrainingAlert.destroy({
      where: { 
        TrainingDeliveryId: [expiredDelivery.id, criticalDelivery.id, mediumDelivery.id] 
      }
    });
    
    // Remover realizações
    await TrainingDelivery.destroy({
      where: { id: [expiredDelivery.id, criticalDelivery.id, mediumDelivery.id] }
    });
    
    // Remover treinamento
    await training.destroy();
    
    console.log('✅ Dados de teste removidos');

    console.log('\n🎉 Teste do sistema de alertas de treinamento concluído com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro no teste:', error);
    throw error;
  } finally {
    await sequelize.close();
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  testTrainingAlerts()
    .then(() => {
      console.log('✅ Teste concluído');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro no teste:', error);
      process.exit(1);
    });
}

module.exports = testTrainingAlerts;
