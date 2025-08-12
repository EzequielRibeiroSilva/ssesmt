const { Training, TrainingDelivery, Employee, Company, Unit, Function, Sector } = require('../models');
const { Op } = require('sequelize');

/**
 * Buscar treinamentos renováveis para um colaborador
 * GET /api/training-renewals/renewable/:employeeId
 */
const getRenewableTrainings = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { companyId } = req.user;

    // Verificar se o colaborador pertence à empresa do usuário
    const employee = await Employee.findOne({
      where: { id: employeeId },
      include: [{
        model: Unit,
        as: 'unit',
        where: { CompanyId: companyId }
      }]
    });

    if (!employee) {
      return res.status(404).json({ message: 'Colaborador não encontrado' });
    }

    // Buscar treinamentos vencidos que podem ser renovados
    const renewableTrainings = await TrainingDelivery.findAll({
      where: {
        EmployeeId: employeeId,
        status: 'vencido',
        renewedByDeliveryId: null // Ainda não foi renovado
      },
      include: [
        {
          model: Training,
          as: 'training',
          attributes: ['id', 'name', 'category', 'defaultValidityMonths']
        }
      ],
      order: [['expirationDate', 'DESC']] // Mais recentes primeiro
    });

    // Buscar treinamentos equivalentes (mesma categoria)
    const trainingCategories = [...new Set(renewableTrainings.map(rt => rt.training?.category))];
    
    const equivalentTrainings = await Training.findAll({
      where: {
        CompanyId: companyId,
        isActive: true,
        category: { [Op.in]: trainingCategories }
      },
      attributes: ['id', 'name', 'category', 'defaultValidityMonths'],
      order: [['category', 'ASC'], ['name', 'ASC']]
    });

    // Processar dados para resposta
    const processedRenewableTrainings = renewableTrainings.map(delivery => {
      const now = new Date();
      const expiration = new Date(delivery.expirationDate);
      const daysExpired = Math.ceil((now - expiration) / (1000 * 60 * 60 * 24));

      return {
        id: delivery.id,
        trainingName: delivery.training?.name || 'Desconhecido',
        trainingCategory: delivery.training?.category || 'OUTROS',
        trainingDate: delivery.trainingDate,
        expirationDate: delivery.expirationDate,
        daysExpired,
        instructorName: delivery.instructorName,
        notes: delivery.notes,
        training: delivery.training
      };
    });

    res.json({
      employee: {
        id: employee.id,
        name: employee.name,
        matricula: employee.matricula,
        sector: employee.sector?.name,
        function: employee.function?.name
      },
      renewableTrainings: processedRenewableTrainings,
      equivalentTrainings,
      totalRenewable: processedRenewableTrainings.length
    });

  } catch (error) {
    console.error('Erro ao buscar treinamentos renováveis:', error);
    res.status(500).json({ 
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Registrar renovação de treinamento
 * POST /api/training-renewals/register-renewal
 */
const registerRenewal = async (req, res) => {
  try {
    const {
      employeeId,
      trainingId,
      renewsDeliveryId, // ID do treinamento que está sendo renovado
      trainingDate,
      instructorName,
      instructorEntity,
      validityMonths,
      renewalNotes,
      notes
    } = req.body;

    // Processar arquivo de certificado se enviado
    const certificateFile = req.file ? req.file.filename : null;
    const certificateOriginalName = req.file ? req.file.originalname : null;

    const { companyId } = req.user;

    // Validações básicas
    if (!employeeId || !trainingId || !renewsDeliveryId || !trainingDate || !instructorName) {
      return res.status(400).json({ 
        message: 'Campos obrigatórios: employeeId, trainingId, renewsDeliveryId, trainingDate, instructorName' 
      });
    }

    // Verificar se o colaborador pertence à empresa
    const employee = await Employee.findOne({
      where: { id: employeeId },
      include: [{
        model: Unit,
        as: 'unit',
        where: { CompanyId: companyId }
      }]
    });

    if (!employee) {
      return res.status(404).json({ message: 'Colaborador não encontrado' });
    }

    // Verificar se o treinamento original existe e pode ser renovado
    const originalTraining = await TrainingDelivery.findOne({
      where: {
        id: renewsDeliveryId,
        EmployeeId: employeeId,
        status: 'vencido',
        renewedByDeliveryId: null // Ainda não foi renovado
      }
    });

    if (!originalTraining) {
      return res.status(400).json({ 
        message: 'Treinamento original não encontrado ou já foi renovado' 
      });
    }

    // Verificar se o tipo de treinamento existe
    const training = await Training.findOne({
      where: { id: trainingId, CompanyId: companyId, isActive: true }
    });

    if (!training) {
      return res.status(404).json({ message: 'Tipo de treinamento não encontrado' });
    }

    // Calcular data de expiração
    const trainingDateObj = new Date(trainingDate);
    const validity = validityMonths || training.defaultValidityMonths;
    const expirationDate = new Date(trainingDateObj);
    expirationDate.setMonth(expirationDate.getMonth() + validity);

    // Calcular próxima data de treinamento (30 dias antes do vencimento)
    const nextTrainingDate = new Date(expirationDate);
    nextTrainingDate.setDate(nextTrainingDate.getDate() - 30);

    // Iniciar transação
    const transaction = await TrainingDelivery.sequelize.transaction();

    try {
      // 1. Criar novo registro de treinamento (renovação)
      const newDelivery = await TrainingDelivery.create({
        EmployeeId: employeeId,
        TrainingId: trainingId,
        trainingDate: trainingDateObj,
        instructorName: instructorName.trim(),
        instructorEntity: instructorEntity?.trim() || null,
        certificateFile: certificateFile || null,
        certificateOriginalName: certificateOriginalName || null,
        validityMonths: validity,
        expirationDate,
        nextTrainingDate,
        employeeSignature: null,
        employeeConfirmation: false,
        confirmationDate: null,
        status: 'ativo',
        registeredBy: req.user.id,
        notes: notes?.trim() || null,
        // Campos de renovação
        renewsDeliveryId: renewsDeliveryId,
        isRenewal: true,
        renewalNotes: renewalNotes?.trim() || null
      }, { transaction });

      // 2. Atualizar treinamento original para status 'renovado'
      await originalTraining.update({
        status: 'renovado',
        renewedByDeliveryId: newDelivery.id
      }, { transaction });

      // Confirmar transação
      await transaction.commit();

      // Buscar dados completos para resposta
      const renewalWithDetails = await TrainingDelivery.findByPk(newDelivery.id, {
        include: [
          {
            model: Training,
            as: 'training',
            attributes: ['id', 'name', 'category']
          },
          {
            model: Employee,
            as: 'employee',
            attributes: ['id', 'name', 'matricula']
          },
          {
            model: TrainingDelivery,
            as: 'originalTraining',
            attributes: ['id', 'trainingDate', 'expirationDate']
          }
        ]
      });

      res.status(201).json({
        message: 'Renovação registrada com sucesso',
        renewal: renewalWithDetails,
        originalTrainingId: renewsDeliveryId
      });

    } catch (error) {
      await transaction.rollback();
      throw error;
    }

  } catch (error) {
    console.error('Erro ao registrar renovação:', error);
    res.status(500).json({ 
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Obter timeline de renovações de um treinamento
 * GET /api/training-renewals/timeline/:employeeId/:trainingType
 */
const getTrainingTimeline = async (req, res) => {
  try {
    const { employeeId, trainingType } = req.params;
    const { companyId } = req.user;

    // Verificar se o colaborador pertence à empresa
    const employee = await Employee.findOne({
      where: { id: employeeId },
      include: [{
        model: Unit,
        as: 'unit',
        where: { CompanyId: companyId }
      }]
    });

    if (!employee) {
      return res.status(404).json({ message: 'Colaborador não encontrado' });
    }

    // Buscar tipo de treinamento
    const training = await Training.findOne({
      where: {
        id: trainingType,
        CompanyId: companyId
      }
    });

    if (!training) {
      return res.status(404).json({ message: 'Tipo de treinamento não encontrado' });
    }

    // Buscar todos os treinamentos deste tipo para o colaborador
    const allDeliveries = await TrainingDelivery.findAll({
      where: {
        EmployeeId: employeeId,
        TrainingId: trainingType
      },
      include: [
        {
          model: Training,
          as: 'training',
          attributes: ['id', 'name', 'category']
        },
        {
          model: TrainingDelivery,
          as: 'originalTraining',
          attributes: ['id', 'trainingDate', 'expirationDate', 'status']
        },
        {
          model: TrainingDelivery,
          as: 'renewalTraining',
          attributes: ['id', 'trainingDate', 'expirationDate', 'status']
        }
      ],
      order: [['trainingDate', 'ASC']]
    });

    // Construir timeline ordenada
    const timeline = allDeliveries.map(delivery => {
      const now = new Date();
      const expiration = new Date(delivery.expirationDate);
      const daysUntilExpiration = Math.ceil((expiration - now) / (1000 * 60 * 60 * 24));

      let statusInfo = {
        status: delivery.status,
        label: '',
        color: '',
        isActive: false
      };

      switch (delivery.status) {
        case 'ativo':
          statusInfo.label = 'Ativo';
          statusInfo.color = 'primary';
          statusInfo.isActive = true;
          break;
        case 'vencido':
          statusInfo.label = 'Vencido';
          statusInfo.color = 'destructive';
          break;
        case 'renovado':
          statusInfo.label = 'Renovado';
          statusInfo.color = 'blue';
          break;
        case 'cancelado':
          statusInfo.label = 'Cancelado';
          statusInfo.color = 'muted';
          break;
      }

      return {
        id: delivery.id,
        trainingDate: delivery.trainingDate,
        expirationDate: delivery.expirationDate,
        instructorName: delivery.instructorName,
        instructorEntity: delivery.instructorEntity,
        validityMonths: delivery.validityMonths,
        daysUntilExpiration,
        isRenewal: delivery.isRenewal,
        renewalNotes: delivery.renewalNotes,
        notes: delivery.notes,
        statusInfo,
        originalTraining: delivery.originalTraining,
        renewalTraining: delivery.renewalTraining
      };
    });

    // Identificar o treinamento atual (ativo mais recente)
    const currentTraining = timeline
      .filter(t => t.statusInfo.status === 'ativo')
      .sort((a, b) => new Date(b.trainingDate) - new Date(a.trainingDate))[0];

    res.json({
      employee: {
        id: employee.id,
        name: employee.name,
        matricula: employee.matricula
      },
      training: {
        id: training.id,
        name: training.name,
        category: training.category
      },
      timeline,
      currentTraining,
      totalTrainings: timeline.length,
      totalRenewals: timeline.filter(t => t.isRenewal).length
    });

  } catch (error) {
    console.error('Erro ao buscar timeline de treinamentos:', error);
    res.status(500).json({
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getRenewableTrainings,
  registerRenewal,
  getTrainingTimeline
};
