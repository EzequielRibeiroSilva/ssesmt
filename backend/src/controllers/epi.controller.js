const { Equipment, EquipmentDelivery, Employee, Company, Unit, Alert, Function } = require('../models');

const AuditService = require('../services/auditService');
const epiPdfService = require('../services/epiPdfService');
const simplePdfService = require('../services/simplePdfService');
const epiFormValidationService = require('../services/epiFormValidationService');

// Get all equipment
exports.getAllEquipment = async (req, res, next) => {
  try {
    let equipment;

    // Check authorization based on user type
    if (req.user.type === 'auxiliar') {
      // Para auxiliares, buscar EPIs das empresas das unidades permitidas
      if (!req.allowedCompanyIds || req.allowedCompanyIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Auxiliar não possui acesso a nenhuma unidade'
        });
      }

      equipment = await Equipment.findAll({
        where: { CompanyId: req.allowedCompanyIds },
        order: [['description', 'ASC']]
      });
    } else {
      // Para usuários comuns, buscar empresa do usuário logado
      const company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'Empresa não encontrada para este usuário'
        });
      }

      // FILTRAR APENAS EPIs DA EMPRESA DO USUÁRIO
      equipment = await Equipment.findAll({
        where: { CompanyId: company.id },
        order: [['description', 'ASC']]
      });
    }

    return res.status(200).json({
      success: true,
      count: equipment.length,
      data: equipment
    });
  } catch (error) {
    next(error);
  }
};

// Get equipment by ID
exports.getEquipmentById = async (req, res, next) => {
  try {
    // SEGURANÇA: Buscar empresa do usuário logado
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // FILTRAR APENAS EPIs DA EMPRESA DO USUÁRIO
    const equipment = await Equipment.findOne({
      where: {
        id: req.params.id,
        CompanyId: company.id
      }
    });

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: equipment
    });
  } catch (error) {
    next(error);
  }
};

// Create new equipment
exports.createEquipment = async (req, res, next) => {
  try {
    const { ca, description, protectionType } = req.body;

    // SEGURANÇA: Buscar empresa do usuário logado
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Check if equipment with this CA already exists FOR THIS COMPANY
    const existingEquipment = await Equipment.findOne({
      where: {
        ca,
        CompanyId: company.id
      }
    });
    if (existingEquipment) {
      return res.status(400).json({
        success: false,
        message: 'Equipment with this CA already exists'
      });
    }

    // Create new equipment ASSOCIATED TO USER'S COMPANY
    const newEquipment = await Equipment.create({
      ca,
      description,
      protectionType,
      CompanyId: company.id
    });

    return res.status(201).json({
      success: true,
      data: newEquipment
    });
  } catch (error) {
    next(error);
  }
};

// Update equipment
exports.updateEquipment = async (req, res, next) => {
  try {
    const { ca, description, protectionType } = req.body;
    const equipmentId = req.params.id;

    // SEGURANÇA: Buscar empresa do usuário logado
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Find the equipment ONLY FROM USER'S COMPANY
    const equipment = await Equipment.findOne({
      where: {
        id: equipmentId,
        CompanyId: company.id
      }
    });

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found'
      });
    }

    // Check if updating CA to one that already exists FOR THIS COMPANY
    if (ca && ca !== equipment.ca) {
      const existingEquipment = await Equipment.findOne({
        where: {
          ca,
          CompanyId: company.id
        }
      });
      if (existingEquipment) {
        return res.status(400).json({
          success: false,
          message: 'Equipment with this CA already exists'
        });
      }
    }

    // Update equipment
    const updateData = {};
    if (ca) updateData.ca = ca;
    if (description) updateData.description = description;
    if (protectionType) updateData.protectionType = protectionType;

    await equipment.update(updateData);

    return res.status(200).json({
      success: true,
      data: equipment
    });
  } catch (error) {
    next(error);
  }
};

// Delete equipment
exports.deleteEquipment = async (req, res, next) => {
  try {
    // SEGURANÇA: Buscar empresa do usuário logado
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Find equipment ONLY FROM USER'S COMPANY
    const equipment = await Equipment.findOne({
      where: {
        id: req.params.id,
        CompanyId: company.id
      }
    });

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found'
      });
    }

    // Check if equipment is in use
    const deliveries = await EquipmentDelivery.findOne({
      where: { EquipmentId: equipment.id }
    });

    if (deliveries) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete equipment that is in use'
      });
    }

    await equipment.destroy();

    return res.status(200).json({
      success: true,
      message: 'Equipment deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Register equipment delivery
exports.registerDelivery = async (req, res, next) => {
  try {
    console.log('=== REGISTER DELIVERY REQUEST ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    console.log('Request headers:', req.headers);

    const {
      employeeId,
      equipmentId,
      equipmentCA,
      description,
      deliveryDate,
      quantity,
      nextReplacement,
      returnDate,
      signature,
      deliveryType,
      status
    } = req.body;

    // Check if employee exists and belongs to user's company
    const employee = await Employee.findByPk(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Check authorization based on user type
    if (req.user.type === 'auxiliar') {
      // Para auxiliares, verificar se o colaborador está em uma unidade permitida
      if (!req.allowedUnitIds || req.allowedUnitIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Auxiliar não possui acesso a nenhuma unidade'
        });
      }

      // Verificar se o colaborador pertence a uma das unidades permitidas
      if (!req.allowedUnitIds.includes(employee.UnitId)) {
        return res.status(403).json({
          success: false,
          message: 'Você não tem autorização para registrar entregas para este colaborador'
        });
      }
    } else {
      // Para usuários comuns, verificar se o colaborador pertence à empresa do usuário
      const company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company || employee.CompanyId !== company.id) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to register deliveries for this employee'
        });
      }
    }

    // Find equipment by ID (new approach) or by CA (legacy support)
    let equipment;

    if (equipmentId) {
      // New approach: use equipmentId directly
      equipment = await Equipment.findByPk(equipmentId);
      if (!equipment) {
        return res.status(404).json({
          success: false,
          message: 'Equipment not found'
        });
      }
    } else if (equipmentCA) {
      // Legacy approach: find or create by CA
      equipment = await Equipment.findOne({
        where: { ca: equipmentCA }
      });

      if (!equipment) {
        // Create new equipment if it doesn't exist
        equipment = await Equipment.create({
          ca: equipmentCA,
          description: description
        });
        console.log('Created new equipment:', equipment.id);
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'Either equipmentId or equipmentCA is required'
      });
    }

    // LÓGICA CORRETA: SEMPRE criar novo registro (entrega OU devolução)
    const newDelivery = await EquipmentDelivery.create({
      EmployeeId: employeeId,
      EquipmentId: equipment.id,
      deliveryDate: deliveryType === 'entrega' ? (deliveryDate ? new Date(deliveryDate) : new Date()) : null,
      quantity,
      nextReplacement: nextReplacement ? new Date(nextReplacement) : null,
      returnDate: deliveryType === 'devolucao' ? (returnDate ? new Date(returnDate) : new Date()) : null,
      signature,
      deliveryType,
      registeredBy: req.user.id,
      status: status || (deliveryType === 'devolucao' ? 'resolvido' : 'pendente')
    });

    // Create alert for future replacement if applicable
    if (deliveryType === 'entrega' && nextReplacement) {
      await Alert.create({
        EmployeeId: employeeId,
        EquipmentDeliveryId: newDelivery.id,
        type: 'replacement',
        dueDate: new Date(nextReplacement),
        message: `EPI ${equipment.description} (CA: ${equipment.ca}) needs replacement`,
        status: 'pending'
      });
    }

    // Log auditoria - criação de entrega de EPI
    await AuditService.log({
      user: req.user,
      action: 'EPI_DELIVERY_CREATE',
      resourceType: 'EPI_DELIVERY',
      resourceId: newDelivery.id,
      resourceName: `${equipment.ca} - ${equipment.description} para ${employee.name}`,
      description: `Entrega de EPI "${equipment.ca} - ${equipment.description}" registrada para ${employee.name}`,
      newValues: {
        ...newDelivery.toJSON(),
        equipment: equipment.toJSON(),
        employee: { id: employee.id, name: employee.name }
      },
      req
    });

    return res.status(201).json({
      success: true,
      data: newDelivery
    });
  } catch (error) {
    next(error);
  }
};

// Get equipment deliveries for an employee
exports.getEmployeeDeliveries = async (req, res, next) => {
  try {
    const { employeeId } = req.params;

    // Check if employee exists
    const employee = await Employee.findByPk(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Check authorization based on user type
    if (req.user.type === 'auxiliar') {
      // Para auxiliares, verificar se o colaborador está em uma unidade permitida
      if (!req.allowedUnitIds || req.allowedUnitIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Auxiliar não possui acesso a nenhuma unidade'
        });
      }

      // Verificar se o colaborador pertence a uma das unidades permitidas
      if (!req.allowedUnitIds.includes(employee.UnitId)) {
        return res.status(403).json({
          success: false,
          message: 'Você não tem autorização para visualizar as entregas deste colaborador'
        });
      }
    } else {
      // Para usuários comuns, verificar se o colaborador pertence à empresa do usuário
      const company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company || employee.CompanyId !== company.id) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to view deliveries for this employee'
        });
      }
    }

    // Get all deliveries for this employee - HISTÓRICO COMPLETO (entregas E devoluções)
    const deliveries = await EquipmentDelivery.findAll({
      where: { EmployeeId: employeeId },
      include: [{ model: Equipment }],
      order: [
        // First order by createdAt (when the record was created) - most recent first
        ['createdAt', 'DESC'],
        // Then by deliveryDate as secondary sort
        ['deliveryDate', 'DESC']
      ]
    });

    return res.status(200).json({
      success: true,
      count: deliveries.length,
      data: deliveries
    });
  } catch (error) {
    next(error);
  }
};

// Update equipment delivery
exports.updateDelivery = async (req, res, next) => {
  try {
    const { returnDate, status } = req.body;
    const deliveryId = req.params.id;

    // Find the delivery
    const delivery = await EquipmentDelivery.findByPk(deliveryId, {
      include: [{ model: Employee }]
    });
    
    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: 'Delivery record not found'
      });
    }

    // Check if user is authorized to update this delivery
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || delivery.Employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this delivery'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = delivery.toJSON();

    // Update delivery
    const updateData = {};
    if (returnDate) updateData.returnDate = new Date(returnDate);
    if (status) updateData.status = status;

    await delivery.update(updateData);

    // If marking as returned/resolved, update any related alerts
    if (status === 'resolvido') {
      await Alert.update(
        { status: 'resolved' },
        { where: { EquipmentDeliveryId: delivery.id } }
      );
    }

    // Log auditoria - atualização de entrega de EPI
    await AuditService.log({
      user: req.user,
      action: 'EPI_DELIVERY_UPDATE',
      resourceType: 'EPI_DELIVERY',
      resourceId: delivery.id,
      resourceName: `Entrega ID: ${delivery.id}`,
      description: `Entrega de EPI foi atualizada${status === 'resolvido' ? ' e marcada como resolvida' : ''}`,
      oldValues: originalData,
      newValues: updateData,
      req
    });

    return res.status(200).json({
      success: true,
      data: delivery
    });
  } catch (error) {
    next(error);
  }
};

// Download employee EPI form
exports.downloadEmployeeEPIForm = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    // Log removido por segurança
    // Check if employee exists and belongs to user's company
    const employee = await Employee.findByPk(employeeId, {
      include: [
        { model: Company },
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name', 'cnpj', 'address', 'phone', 'email', 'isMainUnit']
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

    // Check authorization based on user type
    if (req.user.type === 'auxiliar') {
      // Para auxiliares, verificar se o colaborador está em uma unidade permitida
      if (!req.allowedUnitIds || req.allowedUnitIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Auxiliar não possui acesso a nenhuma unidade'
        });
      }

      // Verificar se o colaborador pertence a uma das unidades permitidas
      if (!req.allowedUnitIds.includes(employee.UnitId)) {
        return res.status(403).json({
          success: false,
          message: 'Você não tem autorização para baixar a ficha de EPI deste colaborador'
        });
      }
    } else {
      // Para usuários comuns, verificar se o colaborador pertence à empresa do usuário
      const company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company || employee.CompanyId !== company.id) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to download EPI form for this employee'
        });
      }
    }

    // Get all deliveries for this employee - HISTÓRICO COMPLETO (entregas E devoluções)
    const deliveries = await EquipmentDelivery.findAll({
      where: { EmployeeId: employeeId },
      include: [{ model: Equipment }],
      order: [
        ['createdAt', 'DESC'],
        ['deliveryDate', 'DESC']
      ]
    });

    // Generate EPI form data
    const formData = {
      employee: {
        id: employee.id,
        name: employee.name,
        matricula: employee.matricula,
        setor: employee.setor,
        funcao: employee.funcao, // Campo antigo para compatibilidade
        function: employee.function, // Campo novo estruturado
        admissao: employee.admissao,
        status: employee.status
      },
      unit: {
        name: employee.unit?.name || 'Unidade não especificada',
        cnpj: employee.unit?.cnpj || company.cnpj,
        address: employee.unit?.address || null,
        phone: employee.unit?.phone || null,
        email: employee.unit?.email || null,
        isMainUnit: employee.unit?.isMainUnit || false
      },
      deliveries: deliveries.map(delivery => ({
        id: delivery.id,
        equipment: {
          ca: delivery.Equipment?.ca || 'N/A',
          description: delivery.Equipment?.description || 'EPI não especificado',
          protectionType: delivery.Equipment?.protectionType || 'N/A'
        },
        deliveryDate: delivery.deliveryDate,
        quantity: delivery.quantity,
        nextReplacement: delivery.nextReplacement,
        returnDate: delivery.returnDate,
        deliveryType: delivery.deliveryType || 'entrega',
        status: delivery.status || 'pendente',
        signature: delivery.signature,
        createdAt: delivery.createdAt
      })),
      generatedAt: new Date().toISOString(),
      generatedBy: req.user.email
    };

    // Return form data for frontend PDF generation
    console.log('📄 Retornando dados da ficha de EPI para geração no frontend...');

    // Log auditoria - acesso aos dados da ficha
    await AuditService.log({
      user: req.user,
      action: 'REPORT_ACCESS',
      resourceType: 'REPORT',
      resourceId: employee.id,
      resourceName: `Ficha EPI - ${employee.name}`,
      description: `Dados da ficha de EPI acessados para funcionário ${employee.name}`,
      newValues: {
        employeeId: employee.id,
        employeeName: employee.name,
        deliveriesCount: deliveries.length,
        unitName: employee.unit?.name
      },
      req
    });

    console.log(`✅ Dados da ficha retornados para: ${employee.name}`);
    return res.status(200).json({
      success: true,
      data: formData
    });

  } catch (error) {
    console.error('❌ Erro ao gerar ficha de EPI:', error);
    next(error);
  }
};

// Generate employee EPI form PDF (Backend)
exports.generateEmployeeEPIFormPDF = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    // Log removido por segurança
    // Check if employee exists and belongs to user's company
    const employee = await Employee.findByPk(employeeId, {
      include: [
        { model: Company },
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name', 'cnpj', 'address', 'phone', 'email', 'isMainUnit']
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

    // CORREÇÃO: Buscar company para TODOS os tipos de usuário
    let company;

    // Check authorization based on user type
    if (req.user.type === 'auxiliar') {
      // Para auxiliares, verificar se o colaborador está em uma unidade permitida
      if (!req.allowedUnitIds || req.allowedUnitIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Auxiliar não possui acesso a nenhuma unidade'
        });
      }

      // Verificar se o colaborador pertence a uma das unidades permitidas
      if (!req.allowedUnitIds.includes(employee.UnitId)) {
        return res.status(403).json({
          success: false,
          message: 'Você não tem autorização para gerar a ficha de EPI deste colaborador'
        });
      }

      // CORREÇÃO: Buscar company através do colaborador para auxiliares
      company = await Company.findByPk(employee.CompanyId);

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'Empresa do colaborador não encontrada'
        });
      }
    } else {
      // Para usuários comuns, verificar se o colaborador pertence à empresa do usuário
      company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company || employee.CompanyId !== company.id) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to generate EPI form for this employee'
        });
      }
    }

    // Get employee deliveries - HISTÓRICO COMPLETO (entregas E devoluções)
    const deliveries = await EquipmentDelivery.findAll({
      where: { EmployeeId: employeeId },
      include: [{ model: Equipment }],
      order: [['createdAt', 'DESC'], ['deliveryDate', 'DESC']]
    });

    // Buscar confirmação de ficha
    let fichaConfirmation = null;
    try {
      const confirmationService = require('../services/confirmationService');
      const confirmationResult = await confirmationService.getFichaConfirmationByEmployee(employeeId);

      if (confirmationResult.found) {
        fichaConfirmation = confirmationResult.confirmation;
        console.log('📋 Confirmação da ficha encontrada (Puppeteer):', {
          status: fichaConfirmation.status,
          confirmationCode: fichaConfirmation.confirmationCode,
          confirmedAt: fichaConfirmation.confirmedAt
        });
      } else {
        console.log('📋 Nenhuma confirmação de ficha encontrada (Puppeteer)');
      }
    } catch (error) {
      console.warn('⚠️ Erro ao buscar confirmação da ficha (Puppeteer):', error.message);
    }

    // Prepare form data
    const formData = {
      employee: {
        id: employee.id,
        name: employee.name,
        matricula: employee.matricula,
        cpf: employee.cpf, // CPF DO COLABORADOR - CAMPO CRÍTICO PARA FICHA EPI
        setor: employee.setor,
        funcao: employee.funcao, // Campo antigo para compatibilidade
        function: employee.function, // Campo novo estruturado
        admissao: employee.admissao,
        status: employee.status
      },
      unit: {
        name: employee.unit?.name || 'Unidade Principal',
        cnpj: employee.unit?.cnpj || company.cnpj,
        address: employee.unit?.address || null,
        phone: employee.unit?.phone || null,
        email: employee.unit?.email || null,
        isMainUnit: employee.unit?.isMainUnit || false
      },
      company: {
        name: company.name,
        cnpj: company.cnpj,
        address: company.address,
        phone: company.phone,
        email: company.email
      },
      deliveries: deliveries.map(delivery => ({
        id: delivery.id,
        description: delivery.Equipment?.description || 'EPI não informado',
        equipmentCA: delivery.Equipment?.ca || '-',
        protectionType: delivery.Equipment?.protectionType || '-',
        quantity: delivery.quantity,
        deliveryDate: delivery.deliveryDate,
        returnDate: delivery.returnDate,
        nextReplacement: delivery.nextReplacement,
        signature: delivery.signature, // Campo correto para código de confirmação
        deliveryType: delivery.deliveryType,
        status: delivery.status
      })),
      fichaConfirmation: fichaConfirmation ? {
        found: true,
        confirmation: fichaConfirmation
      } : {
        found: false,
        confirmation: null
      }
    };

    // Validar dados antes da geração
    console.log('🔍 Validando dados da ficha...');
    const validationResult = epiFormValidationService.validateAndSanitize(formData);

    console.log('📋 Relatório de validação:');
    // Log removido por segurança
    // Se há erros críticos, não gerar o PDF
    if (!validationResult.validation.isValid) {
      console.error('❌ Dados inválidos para geração de PDF');
      return res.status(400).json({
        success: false,
        message: 'Dados insuficientes para gerar a ficha de EPI',
        errors: validationResult.validation.errors,
        warnings: validationResult.validation.warnings
      });
    }

    // Usar dados sanitizados para geração
    const sanitizedFormData = validationResult.sanitizedData;

    // Initialize PDF service if needed
    if (!epiPdfService.browser) {
      await epiPdfService.init();
    }

    // Generate PDF
    const pdfBuffer = await epiPdfService.generateEPIFormPDF(sanitizedFormData);

    // Debug: salvar PDF temporariamente para verificação
    try {
      const fs = require('fs').promises;
      const path = require('path');
      const debugPath = path.join(__dirname, '../../temp/debug-epi-form.pdf');
      await fs.mkdir(path.dirname(debugPath), { recursive: true });
      await fs.writeFile(debugPath, pdfBuffer);
      // Debug log removido por segurança
    } catch (debugError) {
      // Log de objeto removido por segurança
    }

    // Set response headers for PDF download
    const fileName = `ficha_epi_${employee.matricula}_${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-cache');

    // Log auditoria - geração de PDF
    await AuditService.log({
      user: req.user,
      action: 'EPI_FORM_PDF_GENERATE',
      resourceType: 'REPORT',
      resourceId: employee.id,
      resourceName: `Ficha EPI PDF - ${employee.name}`,
      description: `PDF da ficha de EPI gerado para funcionário ${employee.name}`,
      newValues: {
        employeeId: employee.id,
        employeeName: employee.name,
        deliveriesCount: deliveries.length,
        unitName: employee.unit?.name,
        fileName
      },
      req
    });

    console.log(`✅ PDF da ficha gerado com sucesso para: ${employee.name}`);

    // Send PDF buffer
    // CORREÇÃO CRÍTICA: Enviar PDF como binário para evitar serialização JSON
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer, 'binary');

  } catch (error) {
    console.error('❌ Erro ao gerar PDF da ficha de EPI:', error);
    next(error);
  }
};

// Generate employee EPI form PDF (Simple - PDFKit)

// Novo endpoint: Retorna apenas dados da ficha de EPI (para mini-backend mobile)
exports.getEmployeeEPIFormData = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    // Log removido por segurança
    // Buscar dados do funcionário
    const employee = await Employee.findByPk(employeeId, {
      include: [
        {
          model: Company,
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

    // Check authorization based on user type
    if (req.user.type === 'auxiliar') {
      // Para auxiliares, verificar se o colaborador está em uma unidade permitida
      if (!req.allowedUnitIds || req.allowedUnitIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Auxiliar não possui acesso a nenhuma unidade'
        });
      }

      // Verificar se o colaborador pertence a uma das unidades permitidas
      if (!req.allowedUnitIds.includes(employee.UnitId)) {
        return res.status(403).json({
          success: false,
          message: 'Você não tem autorização para acessar os dados da ficha deste colaborador'
        });
      }
    } else {
      // Para usuários comuns, verificar se o colaborador pertence à empresa do usuário
      const company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company || employee.CompanyId !== company.id) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to access this employee\'s form data'
        });
      }
    }

    // Buscar EPIs do funcionário
    const epis = await EquipmentDelivery.findAll({
      where: { EmployeeId: employeeId },
      include: [
        {
          model: Equipment,
          attributes: ['id', 'description', 'ca', 'protectionType']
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
        id: employee.Company?.id,
        name: employee.Company?.name,
        cnpj: employee.Company?.cnpj,
        address: employee.Company?.address,
        unit: 'Unidade Principal' // Pode ser dinâmico se houver campo específico
      },
      epis: epis.map(epi => ({
        id: epi.id,
        description: epi.Equipment?.description,
        ca: epi.Equipment?.ca,
        protectionType: epi.Equipment?.protectionType,
        quantity: epi.quantity || 1,
        deliveryDate: epi.deliveryDate,
        returnDate: epi.returnDate,
        confirmationCode: epi.signature || 'Pendente',
        status: epi.status
      }))
    };

    // Log removido por segurança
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

exports.generateEmployeeEPIFormPDFSimple = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    // Log removido por segurança
    // Check if employee exists - incluindo dados da função
    const employee = await Employee.findOne({
      where: { id: employeeId },
      attributes: ['id', 'name', 'matricula', 'cpf', 'setor', 'funcao', 'admissao', 'status', 'CompanyId', 'UnitId', 'functionId'],
      include: [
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

    // CORREÇÃO: Buscar company para TODOS os tipos de usuário
    let company;

    // Check authorization based on user type
    if (req.user.type === 'auxiliar') {
      // Para auxiliares, verificar se o colaborador está em uma unidade permitida
      if (!req.allowedUnitIds || req.allowedUnitIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Auxiliar não possui acesso a nenhuma unidade'
        });
      }

      // Verificar se o colaborador pertence a uma das unidades permitidas
      if (!req.allowedUnitIds.includes(employee.UnitId)) {
        return res.status(403).json({
          success: false,
          message: 'Você não tem autorização para gerar a ficha de EPI deste colaborador'
        });
      }

      // CORREÇÃO: Buscar company através do colaborador para auxiliares
      company = await Company.findByPk(employee.CompanyId);

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'Empresa do colaborador não encontrada'
        });
      }
    } else {
      // Para usuários comuns, verificar se o colaborador pertence à empresa do usuário
      company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company || employee.CompanyId !== company.id) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to generate EPI form for this employee'
        });
      }
    }

    // Buscar informações da unidade separadamente
    const unit = await Unit.findByPk(employee.UnitId, {
      attributes: ['id', 'name', 'cnpj', 'address', 'phone', 'email', 'isMainUnit']
    });

    // Get employee deliveries - HISTÓRICO COMPLETO (entregas E devoluções)
    const deliveries = await EquipmentDelivery.findAll({
      where: { EmployeeId: employeeId },
      include: [{ model: Equipment }],
      order: [['createdAt', 'DESC'], ['deliveryDate', 'DESC']]
    });

    // Buscar confirmação de ficha
    let fichaConfirmation = null;
    try {
      const confirmationService = require('../services/confirmationService');
      const confirmationResult = await confirmationService.getFichaConfirmationByEmployee(employeeId);

      if (confirmationResult.found) {
        fichaConfirmation = confirmationResult.confirmation;
        console.log('📋 Confirmação da ficha encontrada:', {
          status: fichaConfirmation.status,
          confirmationCode: fichaConfirmation.confirmationCode,
          confirmedAt: fichaConfirmation.confirmedAt
        });
      } else {
        console.log('📋 Nenhuma confirmação de ficha encontrada');
      }
    } catch (error) {
      console.warn('⚠️ Erro ao buscar confirmação da ficha:', error.message);
    }

    // Prepare form data
    const formData = {
      employee: {
        id: employee.id,
        name: employee.name,
        matricula: employee.matricula,
        cpf: employee.cpf, // CPF DO COLABORADOR - CAMPO CRÍTICO PARA FICHA EPI
        setor: employee.setor,
        funcao: employee.funcao, // Campo antigo para compatibilidade
        function: employee.function, // Campo novo estruturado
        admissao: employee.admissao,
        status: employee.status
      },
      unit: {
        name: unit?.name || 'Unidade Principal',
        cnpj: unit?.cnpj || company.cnpj,
        address: unit?.address || null,
        phone: unit?.phone || null,
        email: unit?.email || null,
        isMainUnit: unit?.isMainUnit || false
      },
      company: {
        name: company.name,
        cnpj: company.cnpj,
        address: company.address,
        phone: company.phone,
        email: company.email
      },
      deliveries: deliveries.map(delivery => ({
        id: delivery.id,
        description: delivery.Equipment?.description || 'EPI não informado',
        equipmentCA: delivery.Equipment?.ca || '-',
        protectionType: delivery.Equipment?.protectionType || '-',
        quantity: delivery.quantity,
        deliveryDate: delivery.deliveryDate,
        returnDate: delivery.returnDate,
        nextReplacement: delivery.nextReplacement,
        signature: delivery.signature, // Campo correto para código de confirmação
        deliveryType: delivery.deliveryType,
        status: delivery.status
      })),
      fichaConfirmation: fichaConfirmation ? {
        found: true,
        confirmation: fichaConfirmation
      } : {
        found: false,
        confirmation: null
      }
    };

    // DEBUG: Log dos dados do funcionário para verificar CPF
    // Log removido por segurança
    // Generate PDF using PDFKit
    const pdfBuffer = await simplePdfService.generateSimpleEPIFormPDF(formData);

    // Set response headers for PDF download
    const fileName = `ficha_epi_simples_${employee.matricula}_${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-cache');

    // Log auditoria - geração de PDF
    await AuditService.log({
      user: req.user,
      action: 'EPI_FORM_PDF_GENERATE',
      resourceType: 'REPORT',
      resourceId: employee.id,
      resourceName: `Ficha EPI PDF Simples - ${employee.name}`,
      description: `PDF simples da ficha de EPI gerado para funcionário ${employee.name}`,
      newValues: {
        employeeId: employee.id,
        employeeName: employee.name,
        deliveriesCount: deliveries.length,
        unitName: unit?.name,
        fileName,
        method: 'PDFKit'
      },
      req
    });

    console.log(`✅ PDF simples da ficha gerado com sucesso para: ${employee.name}`);

    // Send PDF buffer
    // CORREÇÃO CRÍTICA: Enviar PDF como binário para evitar serialização JSON
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer, 'binary');

  } catch (error) {
    console.error('❌ Erro ao gerar PDF simples da ficha de EPI:', error);
    next(error);
  }
};