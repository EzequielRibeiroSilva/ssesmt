const { sequelize, User, Company, Unit, Employee, Equipment, EquipmentDelivery } = require('../src/models');

async function createSampleEmployees() {
  try {
    console.log('🚀 Criando funcionários de exemplo...');

    // Buscar a empresa do usuário de teste
    const user = await User.findOne({
      where: { email: 'usuario@empresa.com' },
      include: [{ model: Company, include: [{ model: Unit, as: 'units' }] }]
    });

    if (!user || !user.Company) {
      console.log('❌ Usuário de teste não encontrado ou sem empresa');
      return;
    }

    const company = user.Company;
    const unit = company.units[0];

    if (!unit) {
      console.log('❌ Nenhuma unidade encontrada para a empresa');
      return;
    }

    console.log(`🏢 Empresa: ${company.name}`);
    console.log(`🏭 Unidade: ${unit.name}`);

    // Verificar se já existem funcionários
    const existingEmployees = await Employee.findAll({
      where: { CompanyId: company.id }
    });

    if (existingEmployees.length > 0) {
      console.log(`⏭️ Empresa já possui ${existingEmployees.length} funcionários`);
      return;
    }

    // Criar funcionários de exemplo
    const employees = [
      {
        name: 'João Silva',
        matricula: '001',
        setor: 'Produção',
        funcao: 'Operador',
        admissao: new Date('2023-01-15'),
        status: 'ativo',
        email: 'joao.silva@empresa.com',
        UnitId: unit.id,
        CompanyId: company.id
      },
      {
        name: 'Maria Santos',
        matricula: '002',
        setor: 'Qualidade',
        funcao: 'Analista',
        admissao: new Date('2023-03-20'),
        status: 'ativo',
        email: 'maria.santos@empresa.com',
        UnitId: unit.id,
        CompanyId: company.id
      },
      {
        name: 'Pedro Oliveira',
        matricula: '003',
        setor: 'Manutenção',
        funcao: 'Técnico',
        admissao: new Date('2023-05-10'),
        status: 'ativo',
        email: 'pedro.oliveira@empresa.com',
        UnitId: unit.id,
        CompanyId: company.id
      },
      {
        name: 'Ana Costa',
        matricula: '004',
        setor: 'Administração',
        funcao: 'Assistente',
        admissao: new Date('2023-07-01'),
        status: 'afastado',
        email: 'ana.costa@empresa.com',
        UnitId: unit.id,
        CompanyId: company.id
      },
      {
        name: 'Carlos Ferreira',
        matricula: '005',
        setor: 'Segurança',
        funcao: 'Vigilante',
        admissao: new Date('2023-09-15'),
        status: 'ativo',
        email: 'carlos.ferreira@empresa.com',
        UnitId: unit.id,
        CompanyId: company.id
      }
    ];

    // Criar os funcionários
    const createdEmployees = [];
    for (const employeeData of employees) {
      try {
        const employee = await Employee.create(employeeData);
        createdEmployees.push(employee);
        console.log(`✅ Funcionário criado: ${employee.name} (${employee.matricula})`);
      } catch (error) {
        console.log(`❌ Erro ao criar funcionário ${employeeData.name}:`, error.message);
      }
    }

    // Criar alguns EPIs de exemplo
    const equipments = [
      {
        ca: '12345',
        description: 'Capacete de Segurança',
        protectionType: 'Proteção da Cabeça',
        CompanyId: company.id
      },
      {
        ca: '23456',
        description: 'Óculos de Proteção',
        protectionType: 'Proteção dos Olhos',
        CompanyId: company.id
      },
      {
        ca: '34567',
        description: 'Luvas de Segurança',
        protectionType: 'Proteção das Mãos',
        CompanyId: company.id
      },
      {
        ca: '45678',
        description: 'Botina de Segurança',
        protectionType: 'Proteção dos Pés',
        CompanyId: company.id
      }
    ];

    // Verificar se já existem EPIs
    const existingEquipments = await Equipment.findAll({
      where: { CompanyId: company.id }
    });

    if (existingEquipments.length === 0) {
      console.log('\n🛡️ Criando EPIs de exemplo...');
      const createdEquipments = [];
      for (const equipmentData of equipments) {
        try {
          const equipment = await Equipment.create(equipmentData);
          createdEquipments.push(equipment);
          console.log(`✅ EPI criado: ${equipment.description} (CA: ${equipment.ca})`);
        } catch (error) {
          console.log(`❌ Erro ao criar EPI ${equipmentData.description}:`, error.message);
        }
      }

      // Criar algumas entregas de EPI
      if (createdEmployees.length > 0 && createdEquipments.length > 0) {
        console.log('\n📦 Criando entregas de EPI de exemplo...');
        
        const deliveries = [
          {
            EmployeeId: createdEmployees[0].id,
            EquipmentId: createdEquipments[0].id,
            deliveryDate: new Date('2024-01-15'),
            quantity: 1,
            nextReplacement: new Date('2025-01-15'),
            expirationDate: new Date('2025-01-15'),
            deliveryType: 'entrega',
            registeredBy: user.id,
            status: 'ativo'
          },
          {
            EmployeeId: createdEmployees[1].id,
            EquipmentId: createdEquipments[1].id,
            deliveryDate: new Date('2024-02-01'),
            quantity: 1,
            nextReplacement: new Date('2025-02-01'),
            expirationDate: new Date('2025-02-01'),
            deliveryType: 'entrega',
            registeredBy: user.id,
            status: 'ativo'
          }
        ];

        for (const deliveryData of deliveries) {
          try {
            const delivery = await EquipmentDelivery.create(deliveryData);
            console.log(`✅ Entrega criada: ${delivery.id}`);
          } catch (error) {
            console.log(`❌ Erro ao criar entrega:`, error.message);
          }
        }
      }
    } else {
      console.log(`⏭️ Empresa já possui ${existingEquipments.length} EPIs`);
    }

    console.log('\n🎉 Processo concluído!');
    console.log(`✅ ${createdEmployees.length} funcionários criados`);

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await sequelize.close();
  }
}

createSampleEmployees();
