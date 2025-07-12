const { Employee, Company, Unit } = require('./backend/src/models');

async function testCreateEmployee() {
  try {
    console.log('🧪 Testando criação de colaborador com CPF...');
    
    // Buscar uma empresa e unidade existente
    const company = await Company.findOne();
    const unit = await Unit.findOne();
    
      console.log('❌ Empresa ou unidade não encontrada');
      process.exit(1);
    }
    
    // Criar colaborador de teste
    const testEmployee = await Employee.create({
      name: 'TESTE CPF COLABORADOR',
      matricula: 'TEST-CPF-001',
      cpf: '123.456.789-00',
      setor: 'Teste',
      funcao: 'Testador',
      admissao: new Date(),
      status: 'Ativo',
      CompanyId: company.id,
      UnitId: unit.id
    });
    
    console.log('✅ Colaborador criado:');
    console.log('- ID:', testEmployee.id);
    console.log('- Nome:', testEmployee.name);
    console.log('- CPF:', testEmployee.cpf);
    
    // Buscar novamente para confirmar
    const found = await Employee.findByPk(testEmployee.id, {
      attributes: ['id', 'name', 'cpf']
    });
    
    console.log('🔍 Colaborador encontrado:');
    console.log('- Nome:', found.name);
    console.log('- CPF:', found.cpf);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro:', error.message);
    process.exit(1);
  }
}

testCreateEmployee();
