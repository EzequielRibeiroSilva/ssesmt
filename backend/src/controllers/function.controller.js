const { Function, FunctionEquipment, Equipment, Employee, Company, Sector } = require('../models');
const AuditService = require('../services/auditService');
const { Op } = require('sequelize');

/**
 * Listar todas as funções da empresa do usuário
 */
exports.getAllFunctions = async (req, res, next) => {
  try {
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

    // 🔥 CORREÇÃO CRÍTICA: Obter unitId da query string
    const { unitId } = req.query;

    console.log('🔍 [FUNCTIONS] Parâmetros recebidos:', {
      companyId: company.id,
      unitId: unitId,
      userId: req.user.id
    });

    // Buscar funções da empresa
    const functions = await Function.findAll({
      where: {
        companyId: company.id,
        isActive: true
      },
      include: [
        {
          model: Employee,
          as: 'employees',
          attributes: ['id', 'name'],
          required: false,
          // 🔥 CORREÇÃO CRÍTICA: Filtrar colaboradores por unidade se unitId fornecido
          where: unitId ? { UnitId: unitId } : undefined
        }
      ],
      order: [['name', 'ASC']]
    });

    console.log('🔍 [FUNCTIONS] Funções encontradas:', {
      totalFunctions: functions.length,
      functionsWithEmployees: functions.map(f => ({
        id: f.id,
        name: f.name,
        employeeCount: f.employees?.length || 0,
        employees: f.employees?.map(e => ({ id: e.id, name: e.name })) || []
      }))
    });

    // Adicionar contagem de EPIs para cada função
    const functionsWithCounts = await Promise.all(
      functions.map(async (func) => {
        const equipmentCount = await FunctionEquipment.count({
          where: { functionId: func.id }
        });
        
        const mandatoryCount = await FunctionEquipment.count({
          where: { 
            functionId: func.id,
            mandatory: true
          }
        });

        return {
          ...func.toJSON(),
          employeeCount: func.employees?.length || 0,
          equipmentCount,
          mandatoryCount
        };
      })
    );

    res.json({
      success: true,
      count: functionsWithCounts.length,
      data: functionsWithCounts
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Listar funções de um setor específico
 */
exports.getFunctionsBySector = async (req, res, next) => {
  try {
    const { sectorId } = req.params;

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

    // Verificar se o setor pertence à empresa
    const sector = await Sector.findOne({
      where: {
        id: sectorId,
        companyId: company.id
      }
    });

    if (!sector) {
      return res.status(404).json({
        success: false,
        message: 'Setor não encontrado ou não pertence à sua empresa'
      });
    }

    // Buscar funções do setor
    const functions = await Function.findAll({
      where: {
        sectorId: sectorId,
        companyId: company.id,
        isActive: true
      },
      include: [
        {
          model: Employee,
          as: 'employees',
          attributes: ['id', 'name'],
          required: false
        }
      ],
      order: [['name', 'ASC']]
    });

    // Adicionar contagem de EPIs para cada função
    const functionsWithCounts = await Promise.all(
      functions.map(async (func) => {
        const equipmentCount = await FunctionEquipment.count({
          where: { functionId: func.id }
        });

        const mandatoryCount = await FunctionEquipment.count({
          where: {
            functionId: func.id,
            mandatory: true
          }
        });

        return {
          ...func.toJSON(),
          employeeCount: func.employees?.length || 0,
          equipmentCount,
          mandatoryCount
        };
      })
    );

    res.json({
      success: true,
      count: functionsWithCounts.length,
      sector: sector,
      data: functionsWithCounts
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Obter uma função específica com seus EPIs
 */
exports.getFunctionById = async (req, res, next) => {
  try {
    const { id } = req.params;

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

    // Buscar função com EPIs
    const functionRecord = await Function.findOne({
      where: { 
        id,
        companyId: company.id
      },
      include: [
        {
          model: FunctionEquipment,
          as: 'functionEquipments',
          include: [
            {
              model: Equipment,
              as: 'equipment',
              attributes: ['id', 'ca', 'description', 'protectionType']
            }
          ],
          order: [['priority', 'ASC'], ['mandatory', 'DESC']]
        },
        {
          model: Employee,
          as: 'employees',
          attributes: ['id', 'name', 'matricula']
        }
      ]
    });

    if (!functionRecord) {
      return res.status(404).json({
        success: false,
        message: 'Função não encontrada'
      });
    }

    res.json({
      success: true,
      data: functionRecord
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Criar nova função
 */
exports.createFunction = async (req, res, next) => {
  try {
    const { name, description, riskLevel, sectorId } = req.body;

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

    // Verificar se já existe função com este nome na empresa
    const existingFunction = await Function.findOne({
      where: {
        name,
        companyId: company.id
      }
    });

    if (existingFunction) {
      return res.status(400).json({
        success: false,
        message: 'Já existe uma função com este nome nesta empresa'
      });
    }

    // Validar setor se fornecido
    if (sectorId) {
      const sector = await Sector.findOne({
        where: {
          id: sectorId,
          companyId: company.id
        }
      });

      if (!sector) {
        return res.status(400).json({
          success: false,
          message: 'Setor não encontrado ou não pertence à sua empresa'
        });
      }
    }

    // Criar função
    const newFunction = await Function.create({
      name,
      description,
      riskLevel: riskLevel || 'médio',
      companyId: company.id,
      sectorId: sectorId || null
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'FUNCTION_CREATE',
      resourceType: 'FUNCTION',
      resourceId: newFunction.id,
      resourceName: newFunction.name,
      description: `Função "${newFunction.name}" criada`,
      newValues: { name, description, riskLevel },
      req
    });

    res.status(201).json({
      success: true,
      message: 'Função criada com sucesso',
      data: newFunction
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Atualizar função
 */
exports.updateFunction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, riskLevel, isActive, sectorId } = req.body;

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

    // Buscar função
    const functionRecord = await Function.findOne({
      where: { 
        id,
        companyId: company.id
      }
    });

    if (!functionRecord) {
      return res.status(404).json({
        success: false,
        message: 'Função não encontrada'
      });
    }

    // Verificar se novo nome já existe (se nome foi alterado)
    if (name && name !== functionRecord.name) {
      const existingFunction = await Function.findOne({
        where: {
          name,
          companyId: company.id,
          id: { [Op.ne]: id }
        }
      });

      if (existingFunction) {
        return res.status(400).json({
          success: false,
          message: 'Já existe uma função com este nome nesta empresa'
        });
      }
    }

    // Capturar dados originais para auditoria
    const originalData = functionRecord.toJSON();

    // Validar setor se fornecido
    if (sectorId !== undefined && sectorId !== null) {
      const sector = await Sector.findOne({
        where: {
          id: sectorId,
          companyId: company.id
        }
      });

      if (!sector) {
        return res.status(400).json({
          success: false,
          message: 'Setor não encontrado ou não pertence à sua empresa'
        });
      }
    }

    // Atualizar função
    const updatedData = {};
    if (name !== undefined) updatedData.name = name;
    if (description !== undefined) updatedData.description = description;
    if (riskLevel !== undefined) updatedData.riskLevel = riskLevel;
    if (isActive !== undefined) updatedData.isActive = isActive;
    if (sectorId !== undefined) updatedData.sectorId = sectorId;

    await functionRecord.update(updatedData);

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'FUNCTION_UPDATE',
      resourceType: 'FUNCTION',
      resourceId: functionRecord.id,
      resourceName: functionRecord.name,
      description: `Função "${functionRecord.name}" atualizada`,
      oldValues: originalData,
      newValues: updatedData,
      req
    });

    res.json({
      success: true,
      message: 'Função atualizada com sucesso',
      data: functionRecord
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Obter EPIs de uma função
 */
exports.getFunctionEquipments = async (req, res, next) => {
  try {
    const { id } = req.params;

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

    // Verificar se função existe e pertence à empresa
    const functionRecord = await Function.findOne({
      where: {
        id,
        companyId: company.id
      }
    });

    if (!functionRecord) {
      return res.status(404).json({
        success: false,
        message: 'Função não encontrada'
      });
    }

    // Buscar EPIs da função
    const functionEquipments = await FunctionEquipment.findAll({
      where: { functionId: id },
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'ca', 'description', 'protectionType']
        }
      ],
      order: [['priority', 'ASC'], ['mandatory', 'DESC']]
    });

    // Separar obrigatórios e opcionais
    const mandatory = functionEquipments.filter(fe => fe.mandatory);
    const optional = functionEquipments.filter(fe => !fe.mandatory);

    res.json({
      success: true,
      data: {
        function: functionRecord,
        equipments: {
          mandatory,
          optional,
          total: functionEquipments.length
        }
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Vincular EPI à função (suporte a múltiplos EPIs)
 */
exports.linkEquipmentToFunction = async (req, res, next) => {
  try {
    const { id } = req.params; // functionId
    const { equipmentId, equipmentIds, mandatory = true, priority = 1, notes } = req.body;

    // Log para debug
    console.log('🔧 Dados recebidos:', {
      functionId: id,
      equipmentId,
      equipmentIds,
      mandatory,
      priority,
      notes,
      body: req.body
    });

    // Determinar se é um único EPI ou múltiplos EPIs
    const isMultiple = Array.isArray(equipmentIds) && equipmentIds.length > 0;
    const targetEquipmentIds = isMultiple ? equipmentIds : [equipmentId];

    console.log('🔧 Processamento:', {
      isMultiple,
      targetEquipmentIds,
      hasEquipmentId: !!equipmentId,
      hasEquipmentIds: !!equipmentIds
    });

    if (!targetEquipmentIds.length || targetEquipmentIds.some(id => !id)) {
      console.log('❌ Erro: Nenhum EPI selecionado');
      return res.status(400).json({
        success: false,
        message: 'Pelo menos um EPI deve ser selecionado'
      });
    }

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

    // Verificar se função existe e pertence à empresa
    const functionRecord = await Function.findOne({
      where: {
        id,
        companyId: company.id
      }
    });

    if (!functionRecord) {
      return res.status(404).json({
        success: false,
        message: 'Função não encontrada'
      });
    }

    // Verificar se todos os EPIs existem e pertencem à empresa
    const equipments = await Equipment.findAll({
      where: {
        id: targetEquipmentIds,
        CompanyId: company.id
      }
    });

    if (equipments.length !== targetEquipmentIds.length) {
      return res.status(404).json({
        success: false,
        message: 'Um ou mais EPIs não foram encontrados'
      });
    }

    // Verificar vínculos existentes
    const existingLinks = await FunctionEquipment.findAll({
      where: {
        functionId: id,
        equipmentId: targetEquipmentIds
      }
    });

    const existingEquipmentIds = existingLinks.map(link => link.equipmentId);
    const newEquipmentIds = targetEquipmentIds.filter(eqId => !existingEquipmentIds.includes(eqId));

    if (newEquipmentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: isMultiple ? 'Todos os EPIs selecionados já estão vinculados a esta função' : 'Este EPI já está vinculado a esta função'
      });
    }

    // Criar vínculos para os novos EPIs
    const newLinks = [];
    for (const eqId of newEquipmentIds) {
      const functionEquipment = await FunctionEquipment.create({
        functionId: id,
        equipmentId: eqId,
        mandatory,
        priority,
        notes
      });
      newLinks.push(functionEquipment);
    }

    // Buscar dados completos para resposta
    const fullData = await FunctionEquipment.findAll({
      where: {
        id: newLinks.map(link => link.id)
      },
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'ca', 'description', 'protectionType']
        }
      ]
    });

    // Log de auditoria para cada vínculo criado
    for (const link of newLinks) {
      const equipment = equipments.find(eq => eq.id === link.equipmentId);
      await AuditService.log({
        user: req.user,
        action: 'FUNCTION_EQUIPMENT_LINK',
        resourceType: 'FUNCTION_EQUIPMENT',
        resourceId: link.id,
        resourceName: `${functionRecord.name} - ${equipment.description}`,
        description: `EPI "${equipment.description}" vinculado à função "${functionRecord.name}"`,
        newValues: { functionId: id, equipmentId: link.equipmentId, mandatory, priority, notes },
        req
      });
    }

    const message = isMultiple
      ? `${newLinks.length} EPI(s) vinculado(s) à função com sucesso${existingEquipmentIds.length > 0 ? ` (${existingEquipmentIds.length} já estavam vinculados)` : ''}`
      : 'EPI vinculado à função com sucesso';

    res.status(201).json({
      success: true,
      message,
      data: {
        created: fullData,
        skipped: existingEquipmentIds.length,
        total: targetEquipmentIds.length
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Desvincular EPI da função
 */
exports.unlinkEquipmentFromFunction = async (req, res, next) => {
  try {
    const { id, equipmentId } = req.params; // functionId, equipmentId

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

    // Verificar se função existe e pertence à empresa
    const functionRecord = await Function.findOne({
      where: {
        id,
        companyId: company.id
      }
    });

    if (!functionRecord) {
      return res.status(404).json({
        success: false,
        message: 'Função não encontrada'
      });
    }

    // Buscar vínculo
    const functionEquipment = await FunctionEquipment.findOne({
      where: {
        functionId: id,
        equipmentId
      },
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'ca', 'description']
        }
      ]
    });

    if (!functionEquipment) {
      return res.status(404).json({
        success: false,
        message: 'Vínculo não encontrado'
      });
    }

    // Capturar dados para auditoria
    const originalData = functionEquipment.toJSON();

    // Excluir vínculo
    await functionEquipment.destroy();

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'FUNCTION_EQUIPMENT_UNLINK',
      resourceType: 'FUNCTION_EQUIPMENT',
      resourceId: functionEquipment.id,
      resourceName: `${functionRecord.name} - ${originalData.equipment.description}`,
      description: `EPI "${originalData.equipment.description}" desvinculado da função "${functionRecord.name}"`,
      oldValues: originalData,
      req
    });

    res.json({
      success: true,
      message: 'EPI desvinculado da função com sucesso'
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Atualizar configuração de EPI na função
 */
exports.updateEquipmentConfig = async (req, res, next) => {
  try {
    const { id, equipmentId } = req.params; // functionId, equipmentId
    const { mandatory, priority, notes } = req.body;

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

    // Verificar se função existe e pertence à empresa
    const functionRecord = await Function.findOne({
      where: {
        id,
        companyId: company.id
      }
    });

    if (!functionRecord) {
      return res.status(404).json({
        success: false,
        message: 'Função não encontrada'
      });
    }

    // Buscar vínculo
    const functionEquipment = await FunctionEquipment.findOne({
      where: {
        functionId: id,
        equipmentId
      },
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'ca', 'description']
        }
      ]
    });

    if (!functionEquipment) {
      return res.status(404).json({
        success: false,
        message: 'Vínculo não encontrado'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = functionEquipment.toJSON();

    // Atualizar configuração
    const updatedData = {};
    if (mandatory !== undefined) updatedData.mandatory = mandatory;
    if (priority !== undefined) updatedData.priority = priority;
    if (notes !== undefined) updatedData.notes = notes;

    await functionEquipment.update(updatedData);

    // Buscar dados atualizados
    const updatedFunctionEquipment = await FunctionEquipment.findByPk(functionEquipment.id, {
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'ca', 'description', 'protectionType']
        }
      ]
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'FUNCTION_EQUIPMENT_UPDATE',
      resourceType: 'FUNCTION_EQUIPMENT',
      resourceId: functionEquipment.id,
      resourceName: `${functionRecord.name} - ${originalData.equipment.description}`,
      description: `Configuração do EPI "${originalData.equipment.description}" na função "${functionRecord.name}" atualizada`,
      oldValues: originalData,
      newValues: updatedData,
      req
    });

    res.json({
      success: true,
      message: 'Configuração do EPI atualizada com sucesso',
      data: updatedFunctionEquipment
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Obter EPIs disponíveis para vincular à função
 */
exports.getAvailableEquipments = async (req, res, next) => {
  try {
    const { id } = req.params; // functionId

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

    // Verificar se função existe e pertence à empresa
    const functionRecord = await Function.findOne({
      where: {
        id,
        companyId: company.id
      }
    });

    if (!functionRecord) {
      return res.status(404).json({
        success: false,
        message: 'Função não encontrada'
      });
    }

    // Buscar EPIs já vinculados à função
    const linkedEquipmentIds = await FunctionEquipment.findAll({
      where: { functionId: id },
      attributes: ['equipmentId']
    }).then(results => results.map(r => r.equipmentId));

    // Buscar EPIs disponíveis (não vinculados)
    const availableEquipments = await Equipment.findAll({
      where: {
        CompanyId: company.id,
        id: { [Op.notIn]: linkedEquipmentIds }
      },
      attributes: ['id', 'ca', 'description', 'protectionType'],
      order: [['description', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        function: functionRecord,
        availableEquipments,
        count: availableEquipments.length
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Obter EPIs filtrados por função do colaborador
 * Esta é a funcionalidade principal para o filtro na entrega de EPIs
 */
exports.getEquipmentsByEmployee = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    const { includeAll = false } = req.query; // Opção para incluir todos os EPIs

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

    // Buscar colaborador
    const employee = await Employee.findOne({
      where: {
        id: employeeId,
        CompanyId: company.id
      },
      include: [
        {
          model: Function,
          as: 'function',
          attributes: ['id', 'name', 'riskLevel']
        }
      ]
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Colaborador não encontrado'
      });
    }

    let equipments = [];
    let functionEquipments = [];

    if (employee.functionId && !includeAll) {
      // Colaborador tem função - retornar EPIs da função
      functionEquipments = await FunctionEquipment.findAll({
        where: { functionId: employee.functionId },
        include: [
          {
            model: Equipment,
            as: 'equipment',
            attributes: ['id', 'ca', 'description', 'protectionType']
          }
        ],
        order: [['priority', 'ASC'], ['mandatory', 'DESC']]
      });

      equipments = functionEquipments.map(fe => ({
        ...fe.equipment.toJSON(),
        mandatory: fe.mandatory,
        priority: fe.priority,
        notes: fe.notes,
        fromFunction: true
      }));
    } else {
      // Colaborador sem função OU includeAll=true - retornar todos os EPIs
      const allEquipments = await Equipment.findAll({
        where: { CompanyId: company.id },
        attributes: ['id', 'ca', 'description', 'protectionType'],
        order: [['description', 'ASC']]
      });

      equipments = allEquipments.map(eq => ({
        ...eq.toJSON(),
        mandatory: false,
        priority: 999,
        notes: null,
        fromFunction: false
      }));
    }

    res.json({
      success: true,
      data: {
        employee: {
          id: employee.id,
          name: employee.name,
          matricula: employee.matricula,
          function: employee.function
        },
        equipments,
        summary: {
          total: equipments.length,
          mandatory: equipments.filter(eq => eq.mandatory).length,
          optional: equipments.filter(eq => !eq.mandatory).length,
          hasFunction: !!employee.functionId,
          filtered: !!employee.functionId && !includeAll
        }
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Excluir função
 */
exports.deleteFunction = async (req, res, next) => {
  try {
    const { id } = req.params;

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

    // Buscar função
    const functionRecord = await Function.findOne({
      where: { 
        id,
        companyId: company.id
      }
    });

    if (!functionRecord) {
      return res.status(404).json({
        success: false,
        message: 'Função não encontrada'
      });
    }

    // Verificar se há colaboradores vinculados
    const employeeCount = await Employee.count({
      where: { functionId: id }
    });

    if (employeeCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Não é possível excluir esta função pois há ${employeeCount} colaborador(es) vinculado(s). Remova os vínculos primeiro.`
      });
    }

    // Capturar dados para auditoria
    const originalData = functionRecord.toJSON();

    // Excluir função (isso também excluirá os FunctionEquipments por CASCADE)
    await functionRecord.destroy();

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'FUNCTION_DELETE',
      resourceType: 'FUNCTION',
      resourceId: id,
      resourceName: originalData.name,
      description: `Função "${originalData.name}" excluída`,
      oldValues: originalData,
      req
    });

    res.json({
      success: true,
      message: 'Função excluída com sucesso'
    });

  } catch (error) {
    next(error);
  }
};
