const { Training, TrainingDelivery, Employee, Company, Unit, Function, Sector } = require('../models');
const { Op } = require('sequelize');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

/**
 * Algoritmo híbrido para encontrar o treinamento vigente de um tipo específico
 * Prioridade: Cadeia de renovações > Data mais recente > Status ativo
 */
const findVigenteTraining = (trainingsOfSameType) => {
  if (!trainingsOfSameType || trainingsOfSameType.length === 0) {
    return null;
  }

  // Se há apenas um, é o vigente
  if (trainingsOfSameType.length === 1) {
    return trainingsOfSameType[0];
  }

  // 1. Tentar seguir cadeia de renovações
  // Encontrar treinamentos que não foram renovados (sem renewedByDeliveryId)
  const notRenewed = trainingsOfSameType.filter(t => !t.renewedByDeliveryId);

  if (notRenewed.length === 1) {
    // Se há apenas um não renovado, é o vigente
    return notRenewed[0];
  }

  // 2. Se há múltiplos não renovados ou nenhum vínculo, usar data mais recente
  const sortedByDate = trainingsOfSameType.sort((a, b) =>
    new Date(b.trainingDate) - new Date(a.trainingDate)
  );

  // 3. Entre os mais recentes, preferir status 'ativo'
  const mostRecent = sortedByDate[0];
  const sameDate = sortedByDate.filter(t =>
    new Date(t.trainingDate).getTime() === new Date(mostRecent.trainingDate).getTime()
  );

  if (sameDate.length === 1) {
    return sameDate[0];
  }

  // Se há múltiplos na mesma data, preferir ativo
  const activeInSameDate = sameDate.filter(t => t.status === 'ativo');
  if (activeInSameDate.length > 0) {
    return activeInSameDate[0];
  }

  // Fallback: retornar o primeiro da data mais recente
  return mostRecent;
};

// Configuração do multer para upload de certificados
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/certificates');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `certificate-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Apenas arquivos PDF, JPG ou PNG são permitidos'), false);
    }
  }
});

/**
 * Obter estatísticas de treinamentos por unidade
 */
const getTrainingStats = async (req, res) => {
  try {
    const { unitId } = req.params;
    const { companyId } = req.user;

    // Verificar se a unidade pertence à empresa do usuário
    const unit = await Unit.findOne({
      where: { id: unitId, CompanyId: companyId }
    });

    if (!unit) {
      return res.status(404).json({ message: 'Unidade não encontrada' });
    }

    // Buscar todos os colaboradores da unidade
    const employees = await Employee.findAll({
      where: { UnitId: unitId },
      include: [
        {
          model: TrainingDelivery,
          as: 'trainingDeliveries',
          include: [
            {
              model: Training,
              as: 'training'
            }
          ]
        }
      ]
    });

    let good = 0;
    let attention = 0;
    let urgent = 0;
    let expired = 0;
    let totalTrainings = 0;

    employees.forEach(employee => {
      if (employee.trainingDeliveries && employee.trainingDeliveries.length > 0) {
        totalTrainings += employee.trainingDeliveries.length;
        
        // Verificar o status do último treinamento de cada tipo
        const trainingsByType = {};
        employee.trainingDeliveries.forEach(delivery => {
          const trainingType = delivery.training?.name || 'Desconhecido';
          if (!trainingsByType[trainingType] || 
              new Date(delivery.completionDate) > new Date(trainingsByType[trainingType].completionDate)) {
            trainingsByType[trainingType] = delivery;
          }
        });

        // Calcular status baseado no treinamento mais recente de cada tipo
        Object.values(trainingsByType).forEach(delivery => {
          if (delivery.expirationDate) {
            const now = new Date();
            const expiration = new Date(delivery.expirationDate);
            const daysUntilExpiration = Math.ceil((expiration - now) / (1000 * 60 * 60 * 24));
            
            if (daysUntilExpiration < 0) {
              expired++;
            } else if (daysUntilExpiration <= 7) {
              urgent++;
            } else if (daysUntilExpiration <= 30) {
              attention++;
            } else {
              good++;
            }
          } else {
            good++;
          }
        });
      } else {
        // Colaborador sem treinamentos
        expired++;
      }
    });

    const totalEmployees = employees.length;
    const completionRate = totalEmployees > 0 ? Math.round((good / totalEmployees) * 100) : 0;

    res.json({
      good,
      attention,
      urgent,
      expired,
      totalTrainings,
      totalEmployees,
      completionRate
    });
  } catch (error) {
    console.error('Erro ao buscar estatísticas de treinamentos:', error);
    res.status(500).json({ 
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Obter colaboradores com seus treinamentos
 */
const getEmployeesWithTrainings = async (req, res) => {
  try {
    const { unitId } = req.params;
    const { companyId } = req.user;
    const { page = 1, limit = 10, search, status } = req.query;

    // Verificar se a unidade pertence à empresa do usuário
    const unit = await Unit.findOne({
      where: { id: unitId, CompanyId: companyId }
    });

    if (!unit) {
      return res.status(404).json({ message: 'Unidade não encontrada' });
    }

    const offset = (page - 1) * limit;
    const where = { UnitId: unitId };

    // Filtro de busca
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { matricula: { [Op.like]: `%${search}%` } },
        { cpf: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows: employees } = await Employee.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['name', 'ASC']],
      include: [
        {
          model: TrainingDelivery,
          as: 'trainingDeliveries',
          include: [
            {
              model: Training,
              as: 'training'
            }
          ]
        },
        {
          model: Function,
          as: 'function',
          attributes: ['id', 'name']
        },
        {
          model: Sector,
          as: 'sector',
          attributes: ['id', 'name']
        }
      ]
    });

    // Processar dados dos colaboradores
    console.log('🔍 BACKEND DEBUG - Processando colaboradores:', employees.map(e => ({ id: e.id, name: e.name, matricula: e.matricula })));
    console.log('🔍 BACKEND DEBUG - Unidade consultada:', { unitId, unitName: unit.name });

    const processedEmployees = await Promise.all(employees.map(async (employee) => {
      const trainings = employee.trainingDeliveries || [];
      
      // Calcular status geral do colaborador
      let overallStatus = 'pending'; // Padrão para quem não tem treinamentos (novo colaborador)

      // Debug para Andrade Nunes e Alisson
      if (employee.name?.toLowerCase().includes('andrade') || employee.name?.toLowerCase().includes('alisson')) {
        console.log('🔍 BACKEND DEBUG - Andrade Nunes:', {
          totalTrainings: trainings.length,
          trainingsData: trainings.map(t => ({
            id: t.id,
            status: t.status,
            trainingDate: t.trainingDate,
            expirationDate: t.expirationDate
          }))
        });
      }

      if (trainings.length > 0) {
        // NOVA LÓGICA: Encontrar o treinamento vigente por tipo usando algoritmo híbrido
        const trainingsByType = {};

        // Agrupar treinamentos por tipo
        trainings.forEach(delivery => {
          const typeKey = delivery.TrainingId;
          if (!trainingsByType[typeKey]) {
            trainingsByType[typeKey] = [];
          }
          trainingsByType[typeKey].push(delivery);
        });

        // Para cada tipo, encontrar o treinamento vigente
        const activeTrainings = [];
        Object.values(trainingsByType).forEach(typeTrainings => {
          const vigente = findVigenteTraining(typeTrainings);
          if (vigente) {
            activeTrainings.push(vigente);
          }

          // Debug para Andrade Nunes e Alisson
          if (employee.name?.toLowerCase().includes('andrade') || employee.name?.toLowerCase().includes('alisson')) {
            console.log('🔍 ALGORITMO HÍBRIDO - Tipo de treinamento:', {
              trainingType: typeTrainings[0]?.training?.name || 'Desconhecido',
              totalRegistros: typeTrainings.length,
              registros: typeTrainings.map(t => ({
                id: t.id,
                status: t.status,
                trainingDate: t.trainingDate,
                expirationDate: t.expirationDate,
                renewedByDeliveryId: t.renewedByDeliveryId,
                isRenewal: t.isRenewal
              })),
              vigenteEscolhido: vigente ? {
                id: vigente.id,
                status: vigente.status,
                trainingDate: vigente.trainingDate,
                expirationDate: vigente.expirationDate
              } : null
            });
          }
        });

        // Debug para Andrade Nunes
        if (employee.name?.toLowerCase().includes('andrade')) {
          console.log('🔍 BACKEND DEBUG - Active Trainings:', {
            activeCount: activeTrainings.length,
            activeTrainings: activeTrainings.map(t => ({
              id: t.id,
              status: t.status,
              expirationDate: t.expirationDate
            }))
          });
        }

        // Se não há treinamentos ativos, manter status expired
        if (activeTrainings.length === 0) {
          if (employee.name?.toLowerCase().includes('andrade')) {
            console.log('🔍 BACKEND DEBUG - No active trainings, keeping expired status');
          }
        } else {

        const statuses = activeTrainings.map(delivery => {
          if (delivery.expirationDate) {
            const now = new Date();
            const expiration = new Date(delivery.expirationDate);
            const daysUntilExpiration = Math.ceil((expiration - now) / (1000 * 60 * 60 * 24));

            // Debug para Andrade Nunes
            if (employee.name?.toLowerCase().includes('andrade')) {
              console.log('🔍 BACKEND DEBUG - Calculando status individual:', {
                trainingId: delivery.id,
                expirationDate: delivery.expirationDate,
                now: now.toISOString(),
                expiration: expiration.toISOString(),
                daysUntilExpiration: daysUntilExpiration,
                calculatedStatus: daysUntilExpiration < 0 ? 'expired' :
                                 daysUntilExpiration <= 7 ? 'urgent' :
                                 daysUntilExpiration <= 30 ? 'attention' : 'good'
              });
            }

            if (daysUntilExpiration < 0) return 'expired';
            if (daysUntilExpiration <= 7) return 'urgent';
            if (daysUntilExpiration <= 30) return 'attention';
            return 'good';
          }
          return 'good';
        });

          // Status geral é o pior status encontrado
          if (statuses.includes('expired')) overallStatus = 'expired';
          else if (statuses.includes('urgent')) overallStatus = 'urgent';
          else if (statuses.includes('attention')) overallStatus = 'attention';
          else overallStatus = 'good';

          // Debug para Andrade Nunes e Alisson
          if (employee.name?.toLowerCase().includes('andrade') || employee.name?.toLowerCase().includes('alisson')) {
            console.log('🔍 BACKEND DEBUG - Final Status:', {
              statuses: statuses,
              finalOverallStatus: overallStatus
            });
          }
        }
      } else {
        // Debug para Andrade Nunes e Alisson
        if (employee.name?.toLowerCase().includes('andrade') || employee.name?.toLowerCase().includes('alisson')) {
          console.log('🔍 BACKEND DEBUG - No trainings found, status = expired');
        }
      }

      return {
        ...employee.toJSON(),
        overallStatus,
        trainings: await Promise.all(trainings.map(async (delivery) => {
          // Buscar confirmação digital para obter código
          let confirmationCode = null;
          try {
            const { DigitalConfirmation } = require('../models');
            const confirmation = await DigitalConfirmation.findOne({
              where: {
                documentId: delivery.id,
                type: 'TRAINING'
              },
              attributes: ['token', 'createdAt'],
              order: [['createdAt', 'DESC']]
            });

            if (confirmation) {
              const confirmationService = require('../services/confirmationService');
              confirmationCode = confirmationService.generateVerificationCode(
                'TRAINING',
                new Date(confirmation.createdAt || delivery.createdAt),
                confirmation.token
              );
            }
          } catch (error) {
            console.warn(`Erro ao buscar confirmação para entrega ${delivery.id}:`, error.message);
          }

          return {
            id: delivery.id,
            TrainingId: delivery.TrainingId, // ID do tipo de treinamento
            trainingId: delivery.TrainingId, // Alias para compatibilidade
            trainingName: delivery.training?.name || 'Desconhecido',
            trainingDate: delivery.trainingDate, // Data de realização
            completionDate: delivery.completionDate,
            expirationDate: delivery.expirationDate,
            certificatePath: delivery.certificatePath,
            certificateFile: delivery.certificateFile,
            certificateOriginalName: delivery.certificateOriginalName,
            status: delivery.status,
            notes: delivery.notes,
            validityMonths: delivery.validityMonths,
            confirmationCode, // Código de confirmação CONF-TRE-...
            // Campos de renovação
            isRenewal: delivery.isRenewal,
            renewsDeliveryId: delivery.renewsDeliveryId,
            renewedByDeliveryId: delivery.renewedByDeliveryId,
            renewalNotes: delivery.renewalNotes
          };
        }))
      };
    }));

    // Filtrar por status se especificado
    let filteredEmployees = processedEmployees;
    if (status && status !== 'all') {
      filteredEmployees = processedEmployees.filter(emp => emp.overallStatus === status);
    }

    res.json({
      employees: filteredEmployees,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Erro ao buscar colaboradores com treinamentos:', error);
    res.status(500).json({ 
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Obter tipos de treinamento existentes
 */
const getExistingTrainingTypes = async (req, res) => {
  try {
    const { unitId } = req.params;
    const { companyId } = req.user;

    // Verificar se a unidade pertence à empresa do usuário
    const unit = await Unit.findOne({
      where: { id: unitId, CompanyId: companyId }
    });

    if (!unit) {
      return res.status(404).json({ message: 'Unidade não encontrada' });
    }

    const trainings = await Training.findAll({
      where: { 
        CompanyId: companyId,
        isActive: true 
      },
      attributes: ['id', 'name', 'category', 'defaultValidityMonths'],
      order: [['category', 'ASC'], ['name', 'ASC']]
    });

    res.json(trainings);
  } catch (error) {
    console.error('Erro ao buscar tipos de treinamento:', error);
    res.status(500).json({ 
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getTrainingStats,
  getEmployeesWithTrainings,
  getExistingTrainingTypes,
  upload
};
