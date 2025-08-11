const { Training, TrainingDelivery, Employee, Company, Unit, Function, Sector } = require('../models');
const { Op } = require('sequelize');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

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
    const processedEmployees = employees.map(employee => {
      const trainings = employee.trainingDeliveries || [];
      
      // Calcular status geral do colaborador
      let overallStatus = 'expired'; // Padrão para quem não tem treinamentos
      
      if (trainings.length > 0) {
        const statuses = trainings.map(delivery => {
          if (delivery.expirationDate) {
            const now = new Date();
            const expiration = new Date(delivery.expirationDate);
            const daysUntilExpiration = Math.ceil((expiration - now) / (1000 * 60 * 60 * 24));
            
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
      }

      return {
        ...employee.toJSON(),
        overallStatus,
        trainings: trainings.map(delivery => ({
          id: delivery.id,
          trainingName: delivery.training?.name || 'Desconhecido',
          completionDate: delivery.completionDate,
          expirationDate: delivery.expirationDate,
          certificatePath: delivery.certificatePath,
          status: delivery.status,
          notes: delivery.notes
        }))
      };
    });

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
      attributes: ['id', 'name', 'category', 'validityMonths'],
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
