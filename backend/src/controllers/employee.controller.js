const { Employee, Company, Unit, EquipmentDelivery, Function, sequelize, Equipment, FunctionEquipment } = require('../models');
const AuditService = require('../services/auditService');
const { Op } = require('sequelize');

/**
 * Função para entregar automaticamente EPIs obrigatórios da função
 */
const autoDeliverMandatoryEPIs = async (employeeId, functionId, userId) => {
  try {
    console.log(`🔄 Iniciando entrega automática de EPIs para funcionário ${employeeId}, função ${functionId}`);

    // Buscar EPIs obrigatórios da função
    const mandatoryEPIs = await FunctionEquipment.findAll({
      where: {
        functionId: functionId,
        mandatory: true
      },
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'ca', 'description', 'protectionType']
        }
      ]
    });

    if (mandatoryEPIs.length === 0) {
      console.log(`ℹ️ Nenhum EPI obrigatório encontrado para a função ${functionId}`);
      return;
    }

    console.log(`📦 Encontrados ${mandatoryEPIs.length} EPIs obrigatórios para entrega automática`);

    // Buscar informações do funcionário para logs
    const employee = await Employee.findByPk(employeeId, {
      attributes: ['id', 'name', 'matricula']
    });

    if (!employee) {
      throw new Error('Funcionário não encontrado');
    }

    // Entregar cada EPI obrigatório
    const deliveries = [];
    const today = new Date();

    for (const functionEPI of mandatoryEPIs) {
      try {
        // Verificar se já existe entrega ativa deste EPI para o funcionário
        const existingDelivery = await EquipmentDelivery.findOne({
          where: {
            EmployeeId: employeeId,
            EquipmentId: functionEPI.equipment.id,
            deliveryType: 'entrega',
            [Op.or]: [
              { returnDate: null }, // Sem data de retorno
              { returnDate: { [Op.gt]: today } } // Data de retorno futura
            ]
          },
          order: [['createdAt', 'DESC']]
        });

        if (existingDelivery) {
          console.log(`⚠️ EPI ${functionEPI.equipment.description} já entregue ao funcionário ${employee.name}`);
          continue;
        }

        // Calcular próxima reposição (6 meses por padrão)
        const nextReplacement = new Date();
        nextReplacement.setMonth(nextReplacement.getMonth() + 6);

        // Criar entrega automática
        const delivery = await EquipmentDelivery.create({
          EmployeeId: employeeId,
          EquipmentId: functionEPI.equipment.id,
          quantity: 1, // Quantidade padrão
          deliveryDate: today,
          deliveryType: 'entrega',
          nextReplacement: nextReplacement,
          returnDate: null,
          expirationDate: null,
          signature: null,
          registeredBy: `Sistema (Auto-entrega da função)`,
          status: 'pendente', // Pendente de confirmação
          notes: `Entrega automática - EPI obrigatório da função. Prioridade: ${functionEPI.priority}`
        });

        deliveries.push(delivery);
        console.log(`✅ EPI ${functionEPI.equipment.description} entregue automaticamente para ${employee.name}`);

      } catch (epiError) {
        console.error(`❌ Erro ao entregar EPI ${functionEPI.equipment.description}:`, epiError);
        // Continuar com os próximos EPIs mesmo se um falhar
      }
    }

    console.log(`🎉 Entrega automática concluída: ${deliveries.length}/${mandatoryEPIs.length} EPIs entregues`);
    return deliveries;

  } catch (error) {
    console.error('❌ Erro na entrega automática de EPIs:', error);
    throw error;
  }
};

// Get all employees for the current user's company
exports.getAllEmployees = async (req, res, next) => {
  try {
    const { unitId } = req.query; // Novo parâmetro para filtrar por unidade

    // Construir filtros baseado no tipo de usuário
    let whereClause = {};
    let company = null;

    if (req.user.type === 'auxiliar') {
      // Para auxiliares, usar as unidades permitidas que já foram filtradas pelo middleware
      if (!req.allowedUnitIds || req.allowedUnitIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Auxiliar não possui acesso a nenhuma unidade'
        });
      }

      // Filtrar funcionários apenas das unidades permitidas
      whereClause.UnitId = req.allowedUnitIds;

      // Se unitId específico foi fornecido, verificar se está nas unidades permitidas
      if (unitId) {
        if (!req.allowedUnitIds.includes(unitId)) {
          return res.status(403).json({
            success: false,
            message: 'Acesso negado a esta unidade'
          });
        }
        whereClause.UnitId = unitId;
      }

      // Para auxiliares, buscar a empresa através das unidades permitidas
      const firstUnit = await Unit.findByPk(req.allowedUnitIds[0]);
      if (firstUnit) {
        whereClause.CompanyId = firstUnit.CompanyId;
      }
    } else {
      // Para usuários common/admin/master, usar lógica original
      company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'No company found for this user'
        });
      }

      whereClause.CompanyId = company.id;

      // Se unitId foi fornecido, filtrar por unidade
      if (unitId) {
        // Verificar se a unidade pertence à empresa do usuário
        const unit = await Unit.findOne({
          where: {
            id: unitId,
            CompanyId: company.id
          }
        });

        if (!unit) {
          return res.status(404).json({
            success: false,
            message: 'Unit not found or not authorized'
          });
        }

        whereClause.UnitId = unitId;
      }
    }

    // Get employees with unit and function information
    const employees = await Employee.findAll({
      where: whereClause,
      include: [
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name', 'cnpj', 'isMainUnit'],
          required: false // LEFT JOIN para incluir employees sem unidade
        },
        {
          model: Function,
          as: 'function',
          attributes: ['id', 'name', 'riskLevel'],
          required: false // LEFT JOIN para incluir employees sem função
        }
      ],
      order: [['name', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      count: employees.length,
      data: employees,
      filters: {
        unitId: unitId || null
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get employee by ID
exports.getEmployeeById = async (req, res, next) => {
  try {
    const employee = await Employee.findByPk(req.params.id, {
      include: [
        { model: Company },
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name', 'cnpj', 'isMainUnit'],
          required: false
        },
        {
          model: Function,
          as: 'function',
          attributes: ['id', 'name', 'riskLevel'],
          required: false
        }
      ]
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Check if user is authorized to view this employee
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this employee'
      });
    }

    return res.status(200).json({
      success: true,
      data: employee
    });
  } catch (error) {
    next(error);
  }
};

// Create a new employee
exports.createEmployee = async (req, res, next) => {
  try {
    const { name, matricula, cpf, setor, funcao, admissao, status, unitId, functionId, sectorId, email, isPcd } = req.body;

    // DEBUG: Log dos dados recebidos
    console.log('📝 Dados recebidos para criação de funcionário:', {
      name,
      matricula,
      cpf,
      email,
      setor,
      funcao,
      admissao,
      status,
      unitId,
      functionId,
      sectorId,
      isPcd
    });

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Validar unidade se fornecida
    let validatedUnitId = null;
    if (unitId) {
      const unit = await Unit.findOne({
        where: {
          id: unitId,
          CompanyId: company.id
        }
      });

      if (!unit) {
        return res.status(400).json({
          success: false,
          message: 'Invalid unit ID or unit does not belong to your company'
        });
      }

      validatedUnitId = unitId;
    } else {
      // Se não foi fornecida unidade, usar a unidade principal
      const mainUnit = await Unit.findOne({
        where: {
          CompanyId: company.id,
          isMainUnit: true
        }
      });

      if (mainUnit) {
        validatedUnitId = mainUnit.id;
      }
    }

    // VALIDAÇÃO CRÍTICA: Verificar duplicação de matrícula na mesma unidade
    console.log('🔍 DEBUG - Verificando duplicação de matrícula:', {
      matricula: matricula.trim(),
      validatedUnitId,
      companyId: company.id
    });

    const existingEmployeeByMatricula = await Employee.findOne({
      where: {
        matricula: matricula.trim(),
        UnitId: validatedUnitId,
        CompanyId: company.id
      }
    });

    console.log('🔍 DEBUG - Resultado da busca por matrícula:', {
      found: !!existingEmployeeByMatricula,
      existingEmployee: existingEmployeeByMatricula ? {
        id: existingEmployeeByMatricula.id,
        name: existingEmployeeByMatricula.name,
        matricula: existingEmployeeByMatricula.matricula,
        UnitId: existingEmployeeByMatricula.UnitId
      } : null
    });

    if (existingEmployeeByMatricula) {
      return res.status(400).json({
        success: false,
        message: 'Já existe um colaborador com esta matrícula nesta unidade'
      });
    }

    // VALIDAÇÃO CRÍTICA: Verificar duplicação de nome na mesma unidade
    const existingEmployeeByName = await Employee.findOne({
      where: {
        name: name.trim(),
        UnitId: validatedUnitId,
        CompanyId: company.id
      }
    });

    if (existingEmployeeByName) {
      return res.status(400).json({
        success: false,
        message: 'Já existe um colaborador com este nome nesta unidade'
      });
    }

    // Se sectorId foi fornecido, buscar o nome do setor para preencher o campo setor
    let finalSetor = setor;
    if (sectorId && sectorId !== 'none') {
      try {
        const sector = await sequelize.models.Sector.findByPk(sectorId);
        if (sector) {
          finalSetor = sector.name;
        }
      } catch (error) {
        console.warn('Erro ao buscar setor:', error);
      }
    }

    // Create new employee
    const newEmployee = await Employee.create({
      name,
      matricula,
      cpf: cpf || null, // Campo CPF do colaborador
      setor: finalSetor || '', // Usar nome do setor ou string vazia
      funcao: funcao || '', // Permitir string vazia para compatibilidade
      admissao,
      status: status || 'ativo',
      email: email || null, // Email pessoal do colaborador
      isPcd: isPcd || false, // Campo PCD
      CompanyId: company.id,
      UnitId: validatedUnitId,
      functionId: functionId || null, // Novo campo para função estruturada
      sectorId: sectorId && sectorId !== 'none' ? sectorId : null // Novo campo para setor estruturado
    });

    // Buscar o colaborador criado com informações da unidade, função e setor
    const employeeWithUnit = await Employee.findByPk(newEmployee.id, {
      include: [
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name', 'cnpj', 'isMainUnit']
        },
        {
          model: Function,
          as: 'function',
          attributes: ['id', 'name', 'riskLevel'],
          required: false
        },
        {
          model: sequelize.models.Sector,
          as: 'sector',
          attributes: ['id', 'name', 'description'],
          required: false
        }
      ]
    });

    // Log auditoria - criação de funcionário
    await AuditService.logEmployeeCreate(req.user, employeeWithUnit, req);

    // Variável para armazenar resultado do email
    let emailConfirmationResult = null;

    // Enviar email de confirmação de ficha de EPI automaticamente
    if (email && email.trim() !== '') {
      try {
        const confirmationService = require('../services/confirmationService');

        const fichaConfirmationResult = await confirmationService.createFichaConfirmation({
          employeeId: newEmployee.id,
          email: email.trim(),
          companyId: company.id,
          unitId: validatedUnitId,
          expirationDays: 7
        });

        console.log(`📧 Email de confirmação de ficha enviado para: ${email}`, {
          success: fichaConfirmationResult.success,
          confirmationId: fichaConfirmationResult.confirmationId,
          emailSent: fichaConfirmationResult.emailSent
        });

        // Armazenar resultado para incluir na resposta
        emailConfirmationResult = {
          sent: fichaConfirmationResult.emailSent || false,
          confirmationId: fichaConfirmationResult.confirmationId,
          email: email.trim(),
          expiresAt: fichaConfirmationResult.expiresAt,
          error: fichaConfirmationResult.emailError || null
        };

        // Log de auditoria para envio de email de ficha
        await AuditService.log({
          user: req.user,
          action: 'SEND_FICHA_CONFIRMATION_EMAIL',
          resourceType: 'EMAIL',
          resourceId: fichaConfirmationResult.confirmationId,
          resourceName: `Email Ficha EPI - ${newEmployee.name}`,
          description: `Email de confirmação de ficha de EPI enviado automaticamente para ${email}`,
          newValues: {
            employeeId: newEmployee.id,
            employeeName: newEmployee.name,
            email: email,
            confirmationId: fichaConfirmationResult.confirmationId,
            emailSent: fichaConfirmationResult.emailSent
          },
          req
        });

      } catch (emailError) {
        console.error('⚠️ Erro ao enviar email de confirmação de ficha:', emailError);

        // Armazenar erro para incluir na resposta
        emailConfirmationResult = {
          sent: false,
          email: email.trim(),
          error: emailError.message || 'Erro desconhecido ao enviar email'
        };
      }
    } else {
      console.warn('⚠️ Colaborador criado sem email - não foi possível enviar confirmação de ficha');
      emailConfirmationResult = {
        sent: false,
        email: null,
        error: 'Email não fornecido'
      };
    }

    return res.status(201).json({
      success: true,
      data: employeeWithUnit,
      emailConfirmation: emailConfirmationResult // INCLUIR STATUS DO EMAIL NA RESPOSTA
    });
  } catch (error) {
    next(error);
  }
};

// Update employee
exports.updateEmployee = async (req, res, next) => {
  try {
    const { name, matricula, cpf, setor, funcao, admissao, status, functionId, sectorId, email, isPcd } = req.body;
    const employeeId = req.params.id;

    // Find the employee
    const employee = await Employee.findByPk(employeeId);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = employee.toJSON();

    // Check if user is authorized to update this employee
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this employee'
      });
    }

    // VALIDAÇÃO CRÍTICA: Verificar duplicação de matrícula na mesma unidade (excluindo o próprio funcionário)
    if (matricula) {
      const existingEmployeeByMatricula = await Employee.findOne({
        where: {
          matricula: matricula.trim(),
          UnitId: employee.UnitId,
          CompanyId: company.id,
          id: { [Op.ne]: employeeId } // Excluir o próprio funcionário
        }
      });

      if (existingEmployeeByMatricula) {
        return res.status(400).json({
          success: false,
          message: 'Já existe outro colaborador com esta matrícula nesta unidade'
        });
      }
    }

    // VALIDAÇÃO CRÍTICA: Verificar duplicação de nome na mesma unidade (excluindo o próprio funcionário)
    if (name) {
      const existingEmployeeByName = await Employee.findOne({
        where: {
          name: name.trim(),
          UnitId: employee.UnitId,
          CompanyId: company.id,
          id: { [Op.ne]: employeeId } // Excluir o próprio funcionário
        }
      });

      if (existingEmployeeByName) {
        return res.status(400).json({
          success: false,
          message: 'Já existe outro colaborador com este nome nesta unidade'
        });
      }
    }

    // Se sectorId foi fornecido, buscar o nome do setor para preencher o campo setor
    let finalSetor = setor;
    if (sectorId !== undefined && sectorId && sectorId !== 'none') {
      try {
        const sector = await sequelize.models.Sector.findByPk(sectorId);
        if (sector) {
          finalSetor = sector.name;
        }
      } catch (error) {
        console.warn('Erro ao buscar setor:', error);
      }
    }

    // Update employee
    const updateData = {};
    if (name) updateData.name = name;
    if (matricula) updateData.matricula = matricula;
    if (cpf !== undefined) updateData.cpf = cpf; // Campo CPF do colaborador
    if (setor || finalSetor) updateData.setor = finalSetor || setor;
    if (funcao !== undefined) updateData.funcao = funcao; // Permitir string vazia
    if (admissao) updateData.admissao = admissao;
    if (status) updateData.status = status;
    if (functionId !== undefined) updateData.functionId = functionId; // Permitir null
    if (sectorId !== undefined) updateData.sectorId = sectorId && sectorId !== 'none' ? sectorId : null; // Permitir null
    if (email !== undefined) updateData.email = email; // Email pessoal do colaborador
    if (isPcd !== undefined) updateData.isPcd = isPcd; // Campo PCD

    await employee.update(updateData);



    // Create a history record for this update
    await sequelize.models.EmployeeHistory.create({
      employeeId: employee.id,
      changes: JSON.stringify(updateData),
      updatedBy: req.user.id,
      updatedAt: new Date()
    });

    // Log auditoria - atualização de funcionário
    await AuditService.logEmployeeUpdate(req.user, employee, originalData, updateData, req);

    return res.status(200).json({
      success: true,
      data: employee
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Aplicar entrega automática de EPIs para funcionários existentes
 * Esta função corrige o problema dos EPIs não estarem vinculados às funções
 */
exports.applyAutoEPIDelivery = async (req, res, next) => {
  try {
    console.log('🔄 Iniciando aplicação de entrega automática de EPIs para funcionários existentes...');

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Buscar todos os funcionários da empresa que têm função definida
    const employeesWithFunction = await Employee.findAll({
      where: {
        CompanyId: company.id,
        functionId: { [Op.not]: null }
      },
      include: [
        {
          model: Function,
          as: 'function',
          attributes: ['id', 'name', 'riskLevel']
        }
      ],
      attributes: ['id', 'name', 'matricula', 'functionId']
    });

    if (employeesWithFunction.length === 0) {
      return res.json({
        success: true,
        message: 'Nenhum funcionário com função definida encontrado',
        data: {
          processed: 0,
          delivered: 0,
          errors: 0
        }
      });
    }

    console.log(`📋 Encontrados ${employeesWithFunction.length} funcionários com função definida`);

    let processed = 0;
    let totalDelivered = 0;
    let errors = 0;
    const results = [];

    // Processar cada funcionário
    for (const employee of employeesWithFunction) {
      try {
        processed++;
        console.log(`🔄 Processando funcionário ${employee.name} (${employee.matricula}) - Função: ${employee.function.name}`);

        const deliveries = await autoDeliverMandatoryEPIs(employee.id, employee.functionId, req.user.id);
        const deliveredCount = deliveries ? deliveries.length : 0;
        totalDelivered += deliveredCount;

        results.push({
          employeeId: employee.id,
          employeeName: employee.name,
          employeeMatricula: employee.matricula,
          functionName: employee.function.name,
          episDelivered: deliveredCount,
          success: true
        });

        console.log(`✅ Funcionário ${employee.name}: ${deliveredCount} EPIs entregues`);

      } catch (error) {
        errors++;
        console.error(`❌ Erro ao processar funcionário ${employee.name}:`, error);

        results.push({
          employeeId: employee.id,
          employeeName: employee.name,
          employeeMatricula: employee.matricula,
          functionName: employee.function?.name || 'Função não encontrada',
          episDelivered: 0,
          success: false,
          error: error.message
        });
      }
    }

    console.log(`🎉 Aplicação de entrega automática concluída:`);
    console.log(`   - Funcionários processados: ${processed}`);
    console.log(`   - Total de EPIs entregues: ${totalDelivered}`);
    console.log(`   - Erros: ${errors}`);

    return res.json({
      success: true,
      message: `Entrega automática aplicada com sucesso`,
      data: {
        processed,
        delivered: totalDelivered,
        errors,
        details: results
      }
    });

  } catch (error) {
    console.error('❌ Erro na aplicação de entrega automática:', error);
    next(error);
  }
};

// Delete employee
exports.deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findByPk(req.params.id);
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Check if user is authorized to delete this employee
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this employee'
      });
    }

    // Capturar dados para auditoria antes da exclusão
    const employeeData = employee.toJSON();

    await employee.destroy();

    // Log auditoria - exclusão de funcionário
    await AuditService.logEmployeeDelete(req.user, employeeData, req);

    return res.status(200).json({
      success: true,
      message: 'Employee deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Get employee history
exports.getEmployeeHistory = async (req, res, next) => {
  try {
    const employeeId = req.params.id;

    // Find the employee
    const employee = await Employee.findByPk(employeeId);
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Check if user is authorized to view this employee's history
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this employee\'s history'
      });
    }

    // Get employee history
    const history = await sequelize.models.EmployeeHistory.findAll({
      where: { employeeId },
      order: [['updatedAt', 'DESC']]
    });

    return res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    next(error);
  }
};