const { sequelize } = require('../src/models');
const { Company, Employee, Equipment, EquipmentDelivery, DigitalConfirmation, Unit } = require('../src/models');

async function createSampleData() {
  try {
    console.log('🔍 Criando dados de exemplo para Analytics...');
    
    // Verificar conexão com banco
    await sequelize.authenticate();
    console.log('✅ Conexão com banco estabelecida');
    
    // Buscar primeira empresa
    const company = await Company.findOne();
    
    if (!company) {
      console.log('❌ Nenhuma empresa encontrada. Execute primeiro o script de criação de usuários.');
      return;
    }
    
    console.log(`🏢 Usando empresa: ${company.name} (ID: ${company.id})`);
    
    // Buscar ou criar unidade
    let unit = await Unit.findOne({ where: { CompanyId: company.id } });
    
    if (!unit) {
      unit = await Unit.create({
        name: 'Unidade Principal',
        cnpj: company.cnpj,
        address: 'Rua Principal, 123',
        phone: '11999999999',
        email: 'unidade@empresa.com',
        isMainUnit: true,
        CompanyId: company.id
      });
      console.log('✅ Unidade criada:', unit.name);
    }
    
    // Criar funcionários de exemplo
    const employees = [];
    const employeeNames = [
      'João Silva', 'Maria Santos', 'Pedro Oliveira', 'Ana Costa', 'Carlos Ferreira',
      'Lucia Almeida', 'Roberto Lima', 'Fernanda Rocha', 'Marcos Pereira', 'Julia Martins'
    ];
    
    for (let i = 0; i < employeeNames.length; i++) {
      const existingEmployee = await Employee.findOne({
        where: { matricula: `EMP${String(i + 1).padStart(3, '0')}`, CompanyId: company.id }
      });
      
      if (!existingEmployee) {
        const employee = await Employee.create({
          name: employeeNames[i],
          matricula: `EMP${String(i + 1).padStart(3, '0')}`,
          setor: ['Produção', 'Administrativo', 'Manutenção', 'Qualidade'][i % 4],
          funcao: ['Operador', 'Assistente', 'Técnico', 'Analista'][i % 4],
          admissao: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
          status: 'ativo',
          email: `funcionario${i + 1}@empresa.com`,
          CompanyId: company.id,
          UnitId: unit.id
        });
        employees.push(employee);
        console.log(`✅ Funcionário criado: ${employee.name}`);
      } else {
        employees.push(existingEmployee);
      }
    }
    
    // Criar equipamentos de exemplo
    const equipments = [];
    const equipmentData = [
      { ca: 'CA12345', description: 'Capacete de Segurança', protectionType: 'Proteção da cabeça' },
      { ca: 'CA23456', description: 'Óculos de Proteção', protectionType: 'Proteção dos olhos' },
      { ca: 'CA34567', description: 'Luvas de Segurança', protectionType: 'Proteção das mãos' },
      { ca: 'CA45678', description: 'Botina de Segurança', protectionType: 'Proteção dos pés' },
      { ca: 'CA56789', description: 'Protetor Auricular', protectionType: 'Proteção auditiva' }
    ];
    
    for (const equipData of equipmentData) {
      const existingEquipment = await Equipment.findOne({
        where: { ca: equipData.ca, CompanyId: company.id }
      });
      
      if (!existingEquipment) {
        const equipment = await Equipment.create({
          ...equipData,
          CompanyId: company.id
        });
        equipments.push(equipment);
        console.log(`✅ Equipamento criado: ${equipment.description}`);
      } else {
        equipments.push(existingEquipment);
      }
    }
    
    // Criar entregas de EPI
    const deliveries = [];
    for (let i = 0; i < 50; i++) {
      const employee = employees[Math.floor(Math.random() * employees.length)];
      const equipment = equipments[Math.floor(Math.random() * equipments.length)];
      const deliveryDate = new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000);
      
      const delivery = await EquipmentDelivery.create({
        employeeId: employee.id,
        equipmentId: equipment.id,
        quantity: 1,
        deliveryDate,
        validityDate: new Date(deliveryDate.getTime() + 365 * 24 * 60 * 60 * 1000),
        status: 'delivered',
        CompanyId: company.id,
        UnitId: unit.id
      });
      deliveries.push(delivery);
    }
    console.log(`✅ ${deliveries.length} entregas de EPI criadas`);
    
    // Criar confirmações digitais
    const confirmations = [];
    for (let i = 0; i < 30; i++) {
      const delivery = deliveries[Math.floor(Math.random() * deliveries.length)];
      const employee = employees.find(emp => emp.id === delivery.employeeId);
      const createdAt = new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000);
      
      const status = Math.random() > 0.15 ? 'confirmed' : (Math.random() > 0.5 ? 'pending' : 'expired');
      const confirmedAt = status === 'confirmed' ? 
        new Date(createdAt.getTime() + Math.random() * 48 * 60 * 60 * 1000) : null;
      
      const confirmation = await DigitalConfirmation.create({
        type: 'EPI',
        employeeId: employee.id,
        documentId: delivery.id,
        email: employee.email,
        cpf: `${String(Math.floor(Math.random() * 100000000000)).padStart(11, '0')}`,
        status,
        confirmedAt,
        expiresAt: new Date(createdAt.getTime() + 7 * 24 * 60 * 60 * 1000),
        ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        CompanyId: company.id,
        UnitId: unit.id,
        createdAt,
        updatedAt: confirmedAt || createdAt
      });
      confirmations.push(confirmation);
    }
    console.log(`✅ ${confirmations.length} confirmações digitais criadas`);
    
    console.log('🎉 Dados de exemplo criados com sucesso!');
    console.log('📊 Agora você pode testar o Analytics com dados reais.');
    
  } catch (error) {
    console.error('❌ Erro ao criar dados de exemplo:', error);
  } finally {
    await sequelize.close();
  }
}

// Executar criação de dados
createSampleData();
