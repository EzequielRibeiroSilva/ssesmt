const fs = require('fs');

// Ler o arquivo do controller
let content = fs.readFileSync('epi.controller.js', 'utf8');

// Novo método para retornar apenas dados da ficha (sem gerar PDF)
const newMethod = `
// Novo endpoint: Retorna apenas dados da ficha de EPI (para mini-backend mobile)
exports.getEmployeeEPIFormData = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    console.log('📊 Buscando dados da ficha de EPI para:', employeeId);

    // Buscar dados do funcionário
    const employee = await Employee.findByPk(employeeId, {
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name', 'cnpj', 'address']
        }
      ]
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Funcionário não encontrado'
      });
    }

    // Buscar EPIs do funcionário
    const epis = await EPIDelivery.findAll({
      where: { employeeId },
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'name', 'ca', 'type']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Formatar dados para o template
    const formData = {
      employee: {
        id: employee.id,
        name: employee.name,
        cpf: employee.cpf,
        registration: employee.registration,
        position: employee.position,
        sector: employee.sector,
        admissionDate: employee.admissionDate,
        status: employee.status || 'ATIVO'
      },
      company: {
        id: employee.company?.id,
        name: employee.company?.name,
        cnpj: employee.company?.cnpj,
        address: employee.company?.address,
        unit: 'Unidade Principal' // Pode ser dinâmico se houver campo específico
      },
      epis: epis.map(epi => ({
        id: epi.id,
        description: epi.equipment?.name,
        ca: epi.equipment?.ca,
        protectionType: epi.equipment?.type,
        quantity: epi.quantity || 1,
        deliveryDate: epi.deliveryDate,
        returnDate: epi.returnDate,
        confirmationCode: epi.confirmationCode || 'Pendente',
        status: epi.status
      }))
    };

    console.log('✅ Dados da ficha preparados:', {
      funcionario: formData.employee.name,
      empresa: formData.company.name,
      totalEPIs: formData.epis.length
    });

    return res.json({
      success: true,
      data: formData
    });

  } catch (error) {
    console.error('❌ Erro ao buscar dados da ficha:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: error.message
    });
  }
};

`;

// Encontrar onde inserir o novo método (antes do último exports)
const lastExportsPosition = content.lastIndexOf('exports.generateEmployeeEPIFormPDFSimple');
if (lastExportsPosition === -1) {
  throw new Error('Não foi possível encontrar posição para inserir o novo método');
}

// Inserir o novo método antes do último exports
content = content.slice(0, lastExportsPosition) + newMethod + content.slice(lastExportsPosition);

// Salvar o arquivo
fs.writeFileSync('epi.controller.js', content);
console.log('✅ Novo endpoint de dados adicionado com sucesso!');
