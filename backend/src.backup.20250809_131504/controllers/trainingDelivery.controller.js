const { TrainingDelivery, Training, Employee, Company, Unit, User, TrainingAlert, DigitalConfirmation } = require('../models');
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
            // CORREÇÃO: Só definir confirmationToken quando realmente confirmado
            if (confirmation.status === 'confirmed' && delivery.employeeSignature) {
              deliveryData.confirmationToken = delivery.employeeSignature; // Código no formato CONF-TRE-...
            }
            // NÃO definir confirmationToken para status 'pending' - deixar undefined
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
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    console.log('Request file:', req.file);

    const {
      employeeId,
      trainingId,
      trainingDate,
      instructorName,
      instructorEntity,
      validityMonths,
      employeeSignature,
      employeeConfirmation,
      notes
    } = req.body;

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

    // Calcular data de vencimento
    const trainingDateObj = new Date(trainingDate);
    const validityInMonths = validityMonths || training.defaultValidityMonths;
    const expirationDate = new Date(trainingDateObj);
    expirationDate.setMonth(expirationDate.getMonth() + validityInMonths);

    // Calcular próxima data de treinamento (30 dias antes do vencimento)
    const nextTrainingDate = new Date(expirationDate);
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
      expirationDate,
      nextTrainingDate,
      employeeSignature: employeeSignature || null,
      employeeConfirmation: employeeConfirmation === true || employeeConfirmation === 'true',
      confirmationDate: employeeConfirmation ? new Date() : null,
      status: 'ativo',
      registeredBy: req.user.id,
      notes: notes?.trim() || null
    });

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
      action: 'TRAINING_DELIVERY_CREATE',
      resourceType: 'TRAINING_DELIVERY',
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
        action: 'SEND_TRAINING_CONFIRMATION_WHATSAPP',
        resourceType: 'TRAINING_DELIVERY',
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
      action: 'TRAINING_DELIVERY_UPDATE',
      resourceType: 'TRAINING_DELIVERY',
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
      action: 'TRAINING_CERTIFICATE_DOWNLOAD',
      resourceType: 'TRAINING_DELIVERY',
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
      action: 'TRAINING_DELIVERY_CANCEL',
      resourceType: 'TRAINING_DELIVERY',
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
