const { Training, Company, Function, FunctionTraining } = require('../models');
const AuditService = require('../services/auditService');

// Obter todos os treinamentos da empresa
exports.getAllTrainings = async (req, res, next) => {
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

    // Buscar treinamentos da empresa
    const trainings = await Training.findAll({
      where: { 
        CompanyId: company.id,
        isActive: true 
      },
      order: [['category', 'ASC'], ['name', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      count: trainings.length,
      data: trainings
    });
  } catch (error) {
    next(error);
  }
};

// Obter treinamento por ID
exports.getTrainingById = async (req, res, next) => {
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

    // Buscar treinamento
    const training = await Training.findOne({
      where: { 
        id,
        CompanyId: company.id 
      },
      include: [
        {
          model: Function,
          as: 'functions',
          through: { attributes: ['mandatory', 'priority', 'validityOverride'] },
          attributes: ['id', 'name', 'riskLevel']
        }
      ]
    });

    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Treinamento não encontrado'
      });
    }

    return res.status(200).json({
      success: true,
      data: training
    });
  } catch (error) {
    next(error);
  }
};

// Criar novo treinamento
exports.createTraining = async (req, res, next) => {
  try {
    const { 
      name, 
      description, 
      category, 
      defaultValidityMonths,
      requiresCertificate,
      requiresSignature,
      normativeReference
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

    // Verificar se já existe treinamento com mesmo nome
    const existingTraining = await Training.findOne({
      where: {
        name: name.trim(),
        CompanyId: company.id,
        isActive: true
      }
    });

    if (existingTraining) {
      return res.status(400).json({
        success: false,
        message: 'Já existe um treinamento com este nome na sua empresa'
      });
    }

    // Criar treinamento
    const training = await Training.create({
      name: name.trim(),
      description: description?.trim(),
      category,
      defaultValidityMonths: defaultValidityMonths || 12,
      requiresCertificate: requiresCertificate !== false,
      requiresSignature: requiresSignature !== false,
      normativeReference: normativeReference?.trim(),
      CompanyId: company.id
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'TRAINING_CREATE',
      resourceType: 'TRAINING',
      resourceId: training.id,
      resourceName: training.name,
      description: `Treinamento "${training.name}" foi criado`,
      newValues: training.toJSON(),
      req
    });

    res.status(201).json({
      success: true,
      message: 'Treinamento criado com sucesso',
      data: training
    });
  } catch (error) {
    next(error);
  }
};

// Atualizar treinamento
exports.updateTraining = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { 
      name, 
      description, 
      category, 
      defaultValidityMonths,
      requiresCertificate,
      requiresSignature,
      normativeReference,
      isActive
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

    // Buscar treinamento
    const training = await Training.findOne({
      where: { 
        id,
        CompanyId: company.id 
      }
    });

    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Treinamento não encontrado'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = training.toJSON();

    // Verificar nome duplicado (se mudou)
    if (name && name.trim() !== training.name) {
      const existingTraining = await Training.findOne({
        where: {
          name: name.trim(),
          CompanyId: company.id,
          isActive: true,
          id: { [require('sequelize').Op.ne]: id }
        }
      });

      if (existingTraining) {
        return res.status(400).json({
          success: false,
          message: 'Já existe outro treinamento com este nome na sua empresa'
        });
      }
    }

    // Atualizar treinamento
    await training.update({
      name: name?.trim() || training.name,
      description: description?.trim() || training.description,
      category: category || training.category,
      defaultValidityMonths: defaultValidityMonths || training.defaultValidityMonths,
      requiresCertificate: requiresCertificate !== undefined ? requiresCertificate : training.requiresCertificate,
      requiresSignature: requiresSignature !== undefined ? requiresSignature : training.requiresSignature,
      normativeReference: normativeReference?.trim() || training.normativeReference,
      isActive: isActive !== undefined ? isActive : training.isActive
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'TRAINING_UPDATE',
      resourceType: 'TRAINING',
      resourceId: training.id,
      resourceName: training.name,
      description: `Treinamento "${training.name}" foi atualizado`,
      oldValues: originalData,
      newValues: training.toJSON(),
      req
    });

    res.json({
      success: true,
      message: 'Treinamento atualizado com sucesso',
      data: training
    });
  } catch (error) {
    next(error);
  }
};

// Desativar treinamento (soft delete)
exports.deleteTraining = async (req, res, next) => {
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

    // Buscar treinamento
    const training = await Training.findOne({
      where: { 
        id,
        CompanyId: company.id 
      }
    });

    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Treinamento não encontrado'
      });
    }

    // Desativar (soft delete)
    await training.update({ isActive: false });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'TRAINING_DELETE',
      resourceType: 'TRAINING',
      resourceId: training.id,
      resourceName: training.name,
      description: `Treinamento "${training.name}" foi desativado`,
      oldValues: { isActive: true },
      newValues: { isActive: false },
      req
    });

    res.json({
      success: true,
      message: 'Treinamento desativado com sucesso'
    });
  } catch (error) {
    next(error);
  }
};
