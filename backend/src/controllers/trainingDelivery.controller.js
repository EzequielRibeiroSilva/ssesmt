const { TrainingDelivery, Training, Employee, Company, Unit, User, TrainingAlert, DigitalConfirmation } = require('../models');
const { Op } = require('sequelize');
const AuditService = require('../services/auditService');
const path = require('path');
const fs = require('fs');

// Obter todas as realizações de treinamento da empresa
exports.getAllTrainingDeliveries = async (req, res, next) => {
  try {
    const { unitId, employeeId, trainingId, status, page = 1, limit = 10 } = req.query;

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

    // Construir filtros
    const whereClause = {};
    const includeClause = [
      {
        model: Employee,
        as: 'employee',
        where: { CompanyId: company.id },
        include: [
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj', 'isMainUnit']
          }
        ]
      },
      {
        model: Training,
        as: 'training',
        attributes: ['id', 'name', 'category', 'defaultValidityMonths', 'normativeReference']
      },
      {
        model: User,
        as: 'registeredByUser',
        attributes: ['id', 'name', 'email']
      }
    ];

    // Nota: Confirmações digitais serão buscadas separadamente após a consulta principal

    // Filtros específicos
    if (employeeId) {
      whereClause.EmployeeId = employeeId;
    }

    if (trainingId) {
      whereClause.TrainingId = trainingId;
    }

    if (status) {
      whereClause.status = status;
    }

    // Filtro por unidade
    if (unitId) {
      includeClause[0].where = {
        ...includeClause[0].where,
        UnitId: unitId
      };
    }

    // Paginação
    const offset = (page - 1) * limit;

    const { count, rows: deliveries } = await TrainingDelivery.findAndCountAll({
      where: whereClause,
      include: includeClause,
      order: [['trainingDate', 'DESC'], ['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    // Buscar confirmações digitais para cada entrega
    const deliveriesWithConfirmations = await Promise.all(
      deliveries.map(async (delivery) => {
        try {
          const confirmation = await DigitalConfirmation.findOne({
            where: {
              documentId: delivery.id,
              type: 'TRAINING'
            },
            attributes: ['id', 'token', 'status', 'confirmedAt', 'expiresAt'],
            order: [['createdAt', 'DESC']]
          });

          const deliveryData = delivery.toJSON();
          if (confirmation) {
            // Gerar código de confirmação baseado no token e timestamp
            const confirmationService = require('../services/confirmationService');
            const confirmationCode = confirmationService.generateVerificationCode(
              'TRAINING',
              new Date(confirmation.createdAt || delivery.createdAt),
              confirmation.token
            );

            deliveryData.confirmationCode = confirmationCode; // Código no formato CONF-TRE-...
            deliveryData.confirmationStatus = confirmation.status;
            deliveryData.confirmedAt = confirmation.confirmedAt;
            deliveryData.confirmationExpires = confirmation.expiresAt;
          }

          return deliveryData;
        } catch (error) {
          console.warn(`Erro ao buscar confirmação para entrega ${delivery.id}:`, error.message);
          return delivery.toJSON();
        }
      })
    );

    return res.status(200).json({
      success: true,
      count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: deliveriesWithConfirmations
    });
  } catch (error) {
    console.error('Erro em getAllTrainingDeliveries:', error);
    next(error);
  }
};

// Obter realizações de treinamento por funcionário
exports.getEmployeeTrainingDeliveries = async (req, res, next) => {
  try {
    const { employeeId } = req.params;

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

    // Verificar se o funcionário pertence à empresa
    const employee = await Employee.findOne({
      where: { 
        id: employeeId,
        CompanyId: company.id 
      },
      include: [
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name', 'cnpj']
        }
      ]
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Funcionário não encontrado'
      });
    }

    // Buscar realizações de treinamento
    const deliveries = await TrainingDelivery.findAll({
      where: { EmployeeId: employeeId },
      include: [
        {
          model: Training,
          as: 'training',
          attributes: ['id', 'name', 'category', 'defaultValidityMonths', 'normativeReference']
        },
        {
          model: User,
          as: 'registeredByUser',
          attributes: ['id', 'name', 'email']
        }
      ],
      order: [['trainingDate', 'DESC'], ['createdAt', 'DESC']]
    });

    return res.status(200).json({
      success: true,
      employee: {
        id: employee.id,
        name: employee.name,
        matricula: employee.matricula,
        setor: employee.setor,
        funcao: employee.funcao,
        unit: employee.unit
      },
      count: deliveries.length,
      data: deliveries
    });
  } catch (error) {
    next(error);
  }
};

// Registrar nova realização de treinamento
exports.registerTrainingDelivery = async (req, res, next) => {
  try {
    console.log('=== REGISTER TRAINING DELIVERY REQUEST ===');
    console.log('📝 REGISTRO DE TREINAMENTO - Request body:', JSON.stringify(req.body, null, 2));
    console.log('📝 REGISTRO DE TREINAMENTO - Request file:', req.file);
    console.log('📝 REGISTRO DE TREINAMENTO - User:', req.user?.id, req.user?.email);

    const {
      employeeId,
      trainingId,
      trainingDate,
      instructorName,
      instructorEntity,
      validityMonths,
      expirationDate, // Novo campo para data de vencimento direta
      employeeSignature,
      employeeConfirmation,
      notes,
      // Campos de renovação
      isRenewal,
      renewsDeliveryId,
      renewalNotes
    } = req.body;

    console.log('🔄 Dados de renovação recebidos:', { isRenewal, renewsDeliveryId, renewalNotes });

    // VALIDAÇÃO OBRIGATÓRIA: Se é renovação, deve ter renewsDeliveryId
    if (isRenewal === true || isRenewal === 'true') {
      if (!renewsDeliveryId) {
        return res.status(400).json({
          success: false,
          message: 'Para renovações, é obrigatório informar qual treinamento está sendo renovado (renewsDeliveryId)'
        });
      }

      // Verificar se o treinamento que está sendo renovado existe
      const originalTraining = await TrainingDelivery.findByPk(renewsDeliveryId);
      if (!originalTraining) {
        return res.status(404).json({
          success: false,
          message: 'Treinamento original não encontrado'
        });
      }

      // Verificar se o treinamento original pertence ao mesmo colaborador
      if (originalTraining.EmployeeId !== employeeId) {
        return res.status(400).json({
          success: false,
          message: 'O treinamento que está sendo renovado não pertence a este colaborador'
        });
      }

      // Verificar se o treinamento original já foi renovado
      if (originalTraining.renewedByDeliveryId) {
        return res.status(400).json({
          success: false,
          message: 'Este treinamento já foi renovado anteriormente'
        });
      }

      console.log('✅ Validações de renovação aprovadas para:', originalTraining.id);
    }

    // Verificar se o funcionário existe e pertence à empresa do usuário
    const employee = await Employee.findByPk(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Funcionário não encontrado'
      });
    }

    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'Você não tem autorização para registrar treinamento para este funcionário'
      });
    }

    // Verificar se o treinamento existe e pertence à empresa
    const training = await Training.findOne({
      where: {
        id: trainingId,
        CompanyId: company.id,
        isActive: true
      }
    });

    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Treinamento não encontrado ou inativo'
      });
    }

    // Calcular data de vencimento - NOVA LÓGICA
    const trainingDateObj = new Date(trainingDate);
    let finalExpirationDate;
    let validityInMonths;

    if (expirationDate) {
      // Se data de vencimento foi fornecida diretamente, usar ela
      finalExpirationDate = new Date(expirationDate);
      // Calcular meses para compatibilidade
      const diffTime = finalExpirationDate.getTime() - trainingDateObj.getTime();
      validityInMonths = Math.round(diffTime / (1000 * 60 * 60 * 24 * 30.44));

      console.log('📅 USANDO DATA DE VENCIMENTO DIRETA:', {
        expirationDateReceived: expirationDate,
        finalExpirationDate: finalExpirationDate.toISOString(),
        calculatedValidityMonths: validityInMonths
      });
    } else {
      // Método tradicional: calcular baseado em meses
      validityInMonths = parseInt(validityMonths) || training.defaultValidityMonths;
      finalExpirationDate = new Date(trainingDateObj);
      finalExpirationDate.setMonth(finalExpirationDate.getMonth() + validityInMonths);

      console.log('📅 CALCULANDO DATA DE VENCIMENTO POR MESES:', {
        validityMonthsReceived: validityMonths,
        trainingDefaultValidity: training.defaultValidityMonths,
        finalValidityInMonths: validityInMonths,
        calculatedExpirationDate: finalExpirationDate.toISOString()
      });
    }

    console.log('📅 DATA DE VENCIMENTO FINAL:', {
      expirationDate: finalExpirationDate.toISOString(),
      expirationDateFormatted: finalExpirationDate.toLocaleDateString('pt-BR'),
      validityMonths: validityInMonths
    });

    // Calcular próxima data de treinamento (30 dias antes do vencimento)
    const nextTrainingDate = new Date(finalExpirationDate);
    nextTrainingDate.setDate(nextTrainingDate.getDate() - 30);

    // Processar arquivo de certificado se enviado
    let certificateFile = null;
    let certificateOriginalName = null;

    if (req.file) {
      certificateFile = req.file.filename;
      certificateOriginalName = req.file.originalname;
    }

    // Criar registro de realização de treinamento
    const newDelivery = await TrainingDelivery.create({
      EmployeeId: employeeId,
      TrainingId: trainingId,
      trainingDate: trainingDateObj,
      instructorName: instructorName.trim(),
      instructorEntity: instructorEntity?.trim() || null,
      certificateFile,
      certificateOriginalName,
      validityMonths: validityInMonths,
      expirationDate: finalExpirationDate,
      nextTrainingDate,
      employeeSignature: employeeSignature || null,
      employeeConfirmation: employeeConfirmation === true || employeeConfirmation === 'true',
      confirmationDate: employeeConfirmation ? new Date() : null,
      status: 'ativo',
      registeredBy: req.user.id,
      notes: notes?.trim() || null,
      // Campos de renovação
      isRenewal: isRenewal === true || isRenewal === 'true',
      renewsDeliveryId: renewsDeliveryId || null,
      renewalNotes: renewalNotes?.trim() || null
    });

    console.log('✅ Novo treinamento criado:', {
      id: newDelivery.id,
      isRenewal: newDelivery.isRenewal,
      renewsDeliveryId: newDelivery.renewsDeliveryId
    });

    // Se é uma renovação, criar o vínculo bidirecional
    if (isRenewal && renewsDeliveryId) {
      console.log('🔄 Criando vínculo bidirecional para renovação:', renewsDeliveryId);

      try {
        await TrainingDelivery.update(
          {
            status: 'renovado',
            renewedByDeliveryId: newDelivery.id,
            updatedAt: new Date()
          },
          {
            where: { id: renewsDeliveryId }
          }
        );
        console.log('✅ Treinamento original marcado como renovado');
      } catch (renewalError) {
        console.error('❌ Erro ao marcar treinamento como renovado:', renewalError);
        // Não falhar a operação principal por causa disso, mas logar o erro
      }
    }



    // Buscar o registro criado com relacionamentos
    const createdDelivery = await TrainingDelivery.findByPk(newDelivery.id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          attributes: ['id', 'name', 'matricula']
        },
        {
          model: Training,
          as: 'training',
          attributes: ['id', 'name', 'category', 'normativeReference']
        },
        {
          model: User,
          as: 'registeredByUser',
          attributes: ['id', 'name', 'email']
        }
      ]
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'EPI_DELIVERY_CREATE',
      resourceType: 'EPI_DELIVERY',
      resourceId: newDelivery.id,
      resourceName: `${training.name} para ${employee.name}`,
      description: `Realização de treinamento "${training.name}" registrada para ${employee.name}`,
      newValues: {
        ...newDelivery.toJSON(),
        training: training.toJSON(),
        employee: { id: employee.id, name: employee.name }
      },
      req
    });

    // 📱 ENVIAR WHATSAPP DE CONFIRMAÇÃO DE TREINAMENTO
    try {
      console.log('📱 Criando confirmação digital de treinamento para:', employee.name);

      const confirmationService = require('../services/confirmationService');
      const confirmationResult = await confirmationService.createTrainingConfirmation({
        employeeId: employee.id,
        documentId: newDelivery.id,
        whatsappNumber: employee.phone,
        companyId: req.user.companyId,
        unitId: employee.UnitId,
        expirationDays: 7
      });

      console.log('📱 Resultado da confirmação de treinamento:', {
        success: confirmationResult.success,
        confirmationId: confirmationResult.confirmationId,
        whatsappSent: confirmationResult.whatsappSent
      });

      // Log de auditoria para o WhatsApp
      await AuditService.log({
        user: req.user,
        action: 'EPI_DELIVERY_CREATE',
        resourceType: 'EPI_DELIVERY',
        resourceId: newDelivery.id,
        resourceName: `WhatsApp de confirmação para ${employee.name}`,
        description: `WhatsApp de confirmação de treinamento enviado para ${employee.name}`,
        newValues: {
          confirmationId: confirmationResult.confirmationId,
          whatsappSent: confirmationResult.whatsappSent,
          phone: employee.phone
        },
        req
      });

    } catch (confirmationError) {
      console.error('❌ Erro ao enviar confirmação de treinamento:', confirmationError);
      // Não falhar a criação do treinamento se o WhatsApp falhar
    }

    return res.status(201).json({
      success: true,
      message: 'Realização de treinamento registrada com sucesso',
      data: createdDelivery
    });
  } catch (error) {
    console.error('❌ ERRO DETALHADO NO REGISTRO DE TREINAMENTO:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code,
      sql: error.sql,
      original: error.original
    });

    // Remover arquivo se houve erro e arquivo foi enviado
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Erro ao remover arquivo após falha:', unlinkError);
      }
    }
    next(error);
  }
};

// Atualizar realização de treinamento
exports.updateTrainingDelivery = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      instructorName,
      instructorEntity,
      validityMonths,
      employeeSignature,
      employeeConfirmation,
      notes,
      status
    } = req.body;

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

    // Buscar a realização de treinamento
    const delivery = await TrainingDelivery.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          where: { CompanyId: company.id }
        },
        {
          model: Training,
          as: 'training'
        }
      ]
    });

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: 'Realização de treinamento não encontrada'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = delivery.toJSON();

    // Recalcular datas se a validade mudou
    let updateData = {
      instructorName: instructorName?.trim() || delivery.instructorName,
      instructorEntity: instructorEntity?.trim() || delivery.instructorEntity,
      employeeSignature: employeeSignature || delivery.employeeSignature,
      notes: notes?.trim() || delivery.notes,
      status: status || delivery.status
    };

    // Se a confirmação do funcionário mudou
    if (employeeConfirmation !== undefined) {
      updateData.employeeConfirmation = employeeConfirmation === true || employeeConfirmation === 'true';
      if (updateData.employeeConfirmation && !delivery.confirmationDate) {
        updateData.confirmationDate = new Date();
      }
    }

    // Se a validade mudou, recalcular datas
    if (validityMonths && validityMonths !== delivery.validityMonths) {
      updateData.validityMonths = validityMonths;

      const trainingDate = new Date(delivery.trainingDate);
      const newExpirationDate = new Date(trainingDate);
      newExpirationDate.setMonth(newExpirationDate.getMonth() + validityMonths);

      const newNextTrainingDate = new Date(newExpirationDate);
      newNextTrainingDate.setDate(newNextTrainingDate.getDate() - 30);

      updateData.expirationDate = newExpirationDate;
      updateData.nextTrainingDate = newNextTrainingDate;
    }

    // Processar novo arquivo de certificado se enviado
    if (req.file) {
      // Remover arquivo anterior se existir
      if (delivery.certificateFile) {
        const oldFilePath = path.join(__dirname, '../../uploads/certificates', delivery.certificateFile);
        try {
          if (fs.existsSync(oldFilePath)) {
            fs.unlinkSync(oldFilePath);
          }
        } catch (unlinkError) {
          console.error('Erro ao remover arquivo anterior:', unlinkError);
        }
      }

      updateData.certificateFile = req.file.filename;
      updateData.certificateOriginalName = req.file.originalname;
    }

    // Atualizar registro
    await delivery.update(updateData);

    // Buscar registro atualizado com relacionamentos
    const updatedDelivery = await TrainingDelivery.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          attributes: ['id', 'name', 'matricula']
        },
        {
          model: Training,
          as: 'training',
          attributes: ['id', 'name', 'category', 'normativeReference']
        },
        {
          model: User,
          as: 'registeredByUser',
          attributes: ['id', 'name', 'email']
        }
      ]
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'EPI_DELIVERY_UPDATE',
      resourceType: 'EPI_DELIVERY',
      resourceId: delivery.id,
      resourceName: `${delivery.training.name} para ${delivery.employee.name}`,
      description: `Realização de treinamento "${delivery.training.name}" atualizada para ${delivery.employee.name}`,
      oldValues: originalData,
      newValues: updatedDelivery.toJSON(),
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Realização de treinamento atualizada com sucesso',
      data: updatedDelivery
    });
  } catch (error) {
    // Remover arquivo se houve erro e arquivo foi enviado
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Erro ao remover arquivo após falha:', unlinkError);
      }
    }
    next(error);
  }
};

// Download de certificado
exports.downloadCertificate = async (req, res, next) => {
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

    // Buscar a realização de treinamento
    const delivery = await TrainingDelivery.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          where: { CompanyId: company.id }
        }
      ]
    });

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: 'Realização de treinamento não encontrada'
      });
    }

    if (!delivery.certificateFile) {
      return res.status(404).json({
        success: false,
        message: 'Certificado não encontrado para esta realização'
      });
    }

    const filePath = path.join(__dirname, '../../uploads/certificates', delivery.certificateFile);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Arquivo de certificado não encontrado no servidor'
      });
    }

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'REPORT_GENERATE',
      resourceType: 'EPI_DELIVERY',
      resourceId: delivery.id,
      resourceName: `Certificado - ${delivery.certificateOriginalName}`,
      description: `Download do certificado de treinamento para ${delivery.employee.name}`,
      req
    });

    // Enviar arquivo
    res.download(filePath, delivery.certificateOriginalName || 'certificado.pdf');
  } catch (error) {
    next(error);
  }
};

// Cancelar realização de treinamento
exports.cancelTrainingDelivery = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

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

    // Buscar a realização de treinamento
    const delivery = await TrainingDelivery.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          where: { CompanyId: company.id }
        },
        {
          model: Training,
          as: 'training'
        }
      ]
    });

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: 'Realização de treinamento não encontrada'
      });
    }

    if (delivery.status === 'cancelado') {
      return res.status(400).json({
        success: false,
        message: 'Esta realização de treinamento já foi cancelada'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = delivery.toJSON();

    // Cancelar realização
    await delivery.update({
      status: 'cancelado',
      notes: delivery.notes ?
        `${delivery.notes}\n\n[CANCELADO] Motivo: ${reason || 'Não informado'}` :
        `[CANCELADO] Motivo: ${reason || 'Não informado'}`
    });

    // Cancelar alertas relacionados
    await TrainingAlert.update(
      { status: 'resolved', resolvedAt: new Date(), resolvedBy: req.user.id },
      { where: { TrainingDeliveryId: id, status: 'pending' } }
    );

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'EPI_DELIVERY_DELETE',
      resourceType: 'EPI_DELIVERY',
      resourceId: delivery.id,
      resourceName: `${delivery.training.name} para ${delivery.employee.name}`,
      description: `Realização de treinamento "${delivery.training.name}" cancelada para ${delivery.employee.name}. Motivo: ${reason || 'Não informado'}`,
      oldValues: originalData,
      newValues: { status: 'cancelado', reason },
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Realização de treinamento cancelada com sucesso'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Obter dados consolidados de treinamentos por colaborador para nova interface
 * Otimizado para performance com filtro por unidade
 */
exports.getEmployeesTrainingStatus = async (req, res, next) => {
  try {
    const { unitId, page = 1, limit = 10, search, status } = req.query;

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada'
      });
    }

    // Construir filtros para colaboradores
    const employeeWhere = {
      CompanyId: company.id
    };

    // Filtro por unidade (obrigatório para performance)
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Filtro por busca (nome ou matrícula)
    if (search) {
      employeeWhere[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { matricula: { [Op.iLike]: `%${search}%` } }
      ];
    }

    // Buscar colaboradores com seus treinamentos
    // CORREÇÃO: Separar contagem total da contagem filtrada

    // Total geral de colaboradores (sem filtros de busca, apenas unidade e empresa)
    const baseWhere = {
      CompanyId: company.id,
      ...(unitId && { UnitId: unitId })
    };

    const totalEmployeesGeneral = await Employee.count({
      where: baseWhere,
      distinct: true
    });

    // Total de colaboradores com filtros aplicados (para paginação)
    const totalEmployeesFiltered = await Employee.count({
      where: employeeWhere,
      distinct: true
    });

    // Buscar colaboradores com paginação e includes
    console.log('🔍 [TRAINING STATUS] Buscando colaboradores com treinamentos...');
    const employees = await Employee.findAll({
      where: employeeWhere,
      include: [
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name', 'isMainUnit']
        },
        {
          model: TrainingDelivery,
          as: 'trainingDeliveries',
          required: false,
          include: [
            {
              model: Training,
              as: 'training',
              attributes: ['id', 'name', 'category']
            }
          ],
          order: [['trainingDate', 'DESC']]
        }
      ],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      order: [['name', 'ASC']]
    });

    console.log('🔍 [TRAINING STATUS] Colaboradores encontrados:', employees.length);
    if (employees.length > 0) {
      console.log('🔍 [TRAINING STATUS] Primeiro colaborador:', {
        name: employees[0].name,
        matricula: employees[0].matricula,
        trainingDeliveries: employees[0].trainingDeliveries?.length || 0,
        trainingDeliveriesData: employees[0].trainingDeliveries
      });
    }

    // Processar dados para incluir status calculados
    const processedEmployees = employees.map(employee => {
      const trainings = employee.trainingDeliveries.map(delivery => {
        const now = new Date();
        const expirationDate = new Date(delivery.expirationDate);
        const daysUntilExpiration = Math.ceil((expirationDate - now) / (1000 * 60 * 60 * 24));

        let status = 'active';
        let priority = 'normal';

        if (daysUntilExpiration < 0) {
          status = 'expired';
          priority = 'critical';
        } else if (daysUntilExpiration <= 7) {
          status = 'expiring_soon';
          priority = 'high';
        } else if (daysUntilExpiration <= 30) {
          status = 'expiring_month';
          priority = 'medium';
        }

        return {
          id: delivery.id,
          trainingName: delivery.training?.name || 'Treinamento não especificado',
          trainingCategory: delivery.training?.category || 'OUTROS',
          trainingDate: delivery.trainingDate,
          expirationDate: delivery.expirationDate,
          instructorName: delivery.instructorName,
          instructorEntity: delivery.instructorEntity,
          certificateFile: delivery.certificateFile,
          status,
          priority,
          daysUntilExpiration,
          employeeConfirmation: delivery.employeeConfirmation
        };
      });

      // Calcular estatísticas do colaborador
      const activeTrainings = trainings.filter(t => t.status === 'active').length;
      const expiredTrainings = trainings.filter(t => t.status === 'expired').length;
      const expiringSoon = trainings.filter(t => t.status === 'expiring_soon').length;
      const expiringMonth = trainings.filter(t => t.status === 'expiring_month').length;

      // Determinar status geral do colaborador
      let overallStatus = 'good';
      if (expiredTrainings > 0) {
        overallStatus = 'expired';
      } else if (expiringSoon > 0) {
        overallStatus = 'urgent';
      } else if (expiringMonth > 0) {
        overallStatus = 'attention';
      }

      return {
        id: employee.id,
        name: employee.name,
        matricula: employee.matricula,
        setor: employee.setor,
        funcao: employee.funcao,
        phone: employee.phone,
        unit: employee.unit,
        trainings,
        stats: {
          total: trainings.length,
          active: activeTrainings,
          expired: expiredTrainings,
          expiringSoon,
          expiringMonth
        },
        overallStatus
      };
    });

    // Filtrar por status se especificado
    let filteredEmployees = processedEmployees;
    if (status) {
      filteredEmployees = processedEmployees.filter(emp => emp.overallStatus === status);
    }

    // Calcular estatísticas gerais (baseadas no total geral, não filtrado)
    const totalStats = {
      totalEmployees: totalEmployeesGeneral, // Total geral sem filtros de busca
      good: processedEmployees.filter(emp => emp.overallStatus === 'good').length,
      attention: processedEmployees.filter(emp => emp.overallStatus === 'attention').length,
      urgent: processedEmployees.filter(emp => emp.overallStatus === 'urgent').length,
      critical: processedEmployees.filter(emp => emp.overallStatus === 'expired').length
    };

    return res.status(200).json({
      success: true,
      data: filteredEmployees,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalEmployeesFiltered / limit), // Paginação baseada nos filtrados
        totalItems: totalEmployeesFiltered, // Total de itens filtrados para paginação
        itemsPerPage: parseInt(limit)
      },
      stats: totalStats
    });

  } catch (error) {
    console.error('Erro em getEmployeesTrainingStatus:', error);
    next(error);
  }
};

/**
 * Visualizar certificado de treinamento (preview)
 */
exports.previewCertificate = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Buscar a realização de treinamento
    const delivery = await TrainingDelivery.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          attributes: ['id', 'name', 'CompanyId']
        }
      ]
    });

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: 'Realização de treinamento não encontrada'
      });
    }

    // Verificar se o usuário tem acesso (mesma empresa)
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || delivery.employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado'
      });
    }

    // Verificar se existe certificado
    if (!delivery.certificateFile) {
      return res.status(404).json({
        success: false,
        message: 'Certificado não encontrado'
      });
    }

    // Caminho do arquivo
    const filePath = path.join(__dirname, '../../uploads/certificates', delivery.certificateFile);

    // Verificar se arquivo existe
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Arquivo de certificado não encontrado no servidor'
      });
    }

    // Obter informações do arquivo
    const stats = fs.statSync(filePath);
    const ext = path.extname(delivery.certificateFile).toLowerCase();

    // Determinar content-type
    let contentType = 'application/octet-stream';
    if (ext === '.pdf') contentType = 'application/pdf';
    else if (['.jpg', '.jpeg'].includes(ext)) contentType = 'image/jpeg';
    else if (ext === '.png') contentType = 'image/png';
    else if (ext === '.webp') contentType = 'image/webp';

    // Configurar headers para preview
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', stats.size);
    res.setHeader('Content-Disposition', 'inline; filename="' + delivery.certificateFile + '"');
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache por 1 hora

    // Enviar arquivo
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Erro em previewCertificate:', error);
    next(error);
  }
};

/**
 * Marcar treinamento como renovado
 */
exports.markTrainingAsRenewed = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { renewedByDeliveryId, renewalNotes } = req.body;

    console.log('🔄 Marcando treinamento como renovado:', { id, renewedByDeliveryId });

    // Verificar se o treinamento existe
    const training = await TrainingDelivery.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          include: [
            {
              model: Company,
              as: 'company',
              where: { UserId: req.user.id }
            }
          ]
        }
      ]
    });

    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Treinamento não encontrado'
      });
    }

    // Verificar se o treinamento de renovação existe (se fornecido)
    if (renewedByDeliveryId) {
      const renewalTraining = await TrainingDelivery.findByPk(renewedByDeliveryId);
      if (!renewalTraining) {
        return res.status(404).json({
          success: false,
          message: 'Treinamento de renovação não encontrado'
        });
      }
    }

    // Atualizar o treinamento original
    await training.update({
      status: 'renovado',
      renewedByDeliveryId,
      renewalNotes: renewalNotes || null,
      updatedAt: new Date()
    });

    // Se há um treinamento de renovação, marcar como renovação
    if (renewedByDeliveryId) {
      await TrainingDelivery.update(
        {
          renewsDeliveryId: id,
          isRenewal: true
        },
        {
          where: { id: renewedByDeliveryId }
        }
      );
    }

    console.log('✅ Treinamento marcado como renovado com sucesso');

    res.json({
      success: true,
      message: 'Treinamento marcado como renovado com sucesso',
      data: {
        id: training.id,
        status: 'renovado',
        renewedByDeliveryId,
        renewalNotes
      }
    });

  } catch (error) {
    console.error('❌ Erro ao marcar treinamento como renovado:', error);
    next(error);
  }
};

/**
 * Buscar cadeia de renovações de um treinamento
 */
exports.getTrainingRenewalChain = async (req, res, next) => {
  try {
    const { id } = req.params;

    console.log('🔍 Buscando cadeia de renovações para treinamento:', id);

    // Buscar o treinamento original
    const training = await TrainingDelivery.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          include: [
            {
              model: Company,
              as: 'company',
              where: { UserId: req.user.id }
            }
          ]
        },
        {
          model: Training,
          as: 'training'
        }
      ]
    });

    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Treinamento não encontrado'
      });
    }

    // Buscar toda a cadeia de renovações
    const renewalChain = [];

    // Adicionar o treinamento atual
    renewalChain.push(training);

    // Buscar renovações (treinamentos que renovam este)
    let currentTraining = training;
    while (currentTraining.renewedByDeliveryId) {
      const renewal = await TrainingDelivery.findByPk(currentTraining.renewedByDeliveryId, {
        include: [
          {
            model: Training,
            as: 'training'
          }
        ]
      });

      if (renewal) {
        renewalChain.push(renewal);
        currentTraining = renewal;
      } else {
        break;
      }
    }

    // Buscar treinamento original (se este for uma renovação)
    if (training.renewsDeliveryId) {
      const originalTraining = await TrainingDelivery.findByPk(training.renewsDeliveryId, {
        include: [
          {
            model: Training,
            as: 'training'
          }
        ]
      });

      if (originalTraining) {
        renewalChain.unshift(originalTraining);
      }
    }

    console.log('✅ Cadeia de renovações encontrada:', renewalChain.length, 'treinamentos');

    res.json({
      success: true,
      data: {
        renewalChain: renewalChain.map(t => ({
          id: t.id,
          trainingName: t.training?.name,
          trainingDate: t.trainingDate,
          expirationDate: t.expirationDate,
          status: t.status,
          isRenewal: t.isRenewal,
          renewalNotes: t.renewalNotes,
          renewsDeliveryId: t.renewsDeliveryId,
          renewedByDeliveryId: t.renewedByDeliveryId
        }))
      }
    });

  } catch (error) {
    console.error('❌ Erro ao buscar cadeia de renovações:', error);
    next(error);
  }
};
