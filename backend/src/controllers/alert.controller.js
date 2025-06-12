const { Alert, Employee, EquipmentDelivery, Equipment, Company, Unit } = require('../models');
const AuditService = require('../services/auditService');

// Get all alerts for the current user's company
exports.getAllAlerts = async (req, res, next) => {
  try {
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

    // Get all alerts for employees in this company
    const alerts = await Alert.findAll({
      include: [
        {
          model: Employee,
          where: { CompanyId: company.id },
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao']
        },
        {
          model: EquipmentDelivery,
          include: [{ model: Equipment, attributes: ['id', 'ca', 'description'] }]
        }
      ],
      order: [['dueDate', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  } catch (error) {
    next(error);
  }
};

// Get pending alerts for the current user's company
exports.getPendingAlerts = async (req, res, next) => {
  try {
    const { unitId } = req.query; // Novo parâmetro para filtrar por unidade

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

    // Construir filtros para Employee
    const employeeWhere = { CompanyId: company.id };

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

      employeeWhere.UnitId = unitId;
    }

    // Get pending alerts for employees in this company/unit
    const alerts = await Alert.findAll({
      where: { status: 'pending' },
      include: [
        {
          model: Employee,
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'UnitId'],
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['id', 'name', 'cnpj', 'isMainUnit'],
              required: false
            }
          ]
        },
        {
          model: EquipmentDelivery,
          include: [{
            model: Equipment,
            attributes: ['id', 'ca', 'description'],
            required: false
          }]
        }
      ],
      order: [['dueDate', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts,
      filters: {
        unitId: unitId || null
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get alert by ID
exports.getAlertById = async (req, res, next) => {
  try {
    const alert = await Alert.findByPk(req.params.id, {
      include: [
        { model: Employee },
        {
          model: EquipmentDelivery,
          include: [{
            model: Equipment,
            required: false
          }]
        }
      ]
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    // Check if user is authorized to view this alert
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || alert.Employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this alert'
      });
    }

    return res.status(200).json({
      success: true,
      data: alert
    });
  } catch (error) {
    next(error);
  }
};

// Update alert status
exports.updateAlertStatus = async (req, res, next) => {
  try {
    const alertId = req.params.id;
    const { status } = req.body;

    if (!status || !['pending', 'resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either pending or resolved'
      });
    }

    // Find the alert
    const alert = await Alert.findByPk(alertId, {
      include: [{ model: Employee }]
    });
    
    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    // Check if user is authorized to update this alert
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || alert.Employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this alert'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = alert.toJSON();

    // Update alert status
    await alert.update({ status });

    // If resolving an alert related to equipment delivery, update the delivery status
    if (status === 'resolved' && alert.EquipmentDeliveryId) {
      await EquipmentDelivery.update(
        { status: 'resolvido' },
        { where: { id: alert.EquipmentDeliveryId } }
      );
    }

    // Log auditoria - resolução de alerta
    await AuditService.log({
      user: req.user,
      action: 'ALERT_RESOLVE',
      resourceType: 'ALERT',
      resourceId: alert.id,
      resourceName: `Alerta: ${alert.message}`,
      description: `Alerta foi ${status === 'resolved' ? 'resolvido' : 'atualizado'} para funcionário ${alert.Employee.name}`,
      oldValues: originalData,
      newValues: { status },
      req
    });

    return res.status(200).json({
      success: true,
      data: alert
    });
  } catch (error) {
    next(error);
  }
};

// Delete alert
exports.deleteAlert = async (req, res, next) => {
  try {
    const alertId = req.params.id;

    // Find the alert
    const alert = await Alert.findByPk(alertId, {
      include: [{ model: Employee }]
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    // Check if user is authorized to delete this alert
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || alert.Employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this alert'
      });
    }

    // Delete the alert
    await alert.destroy();

    return res.status(200).json({
      success: true,
      message: 'Alert deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};