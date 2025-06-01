const { Employee, Company, EquipmentDelivery, sequelize } = require('../models');

// Get all employees for the current user's company
exports.getAllEmployees = async (req, res, next) => {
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

    // Get all employees for this company
    const employees = await Employee.findAll({
      where: { CompanyId: company.id },
      order: [['name', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      count: employees.length,
      data: employees
    });
  } catch (error) {
    next(error);
  }
};

// Get employee by ID
exports.getEmployeeById = async (req, res, next) => {
  try {
    const employee = await Employee.findByPk(req.params.id, {
      include: [{ model: Company }]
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
    const { name, matricula, setor, funcao, admissao, status } = req.body;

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

    // Create new employee
    const newEmployee = await Employee.create({
      name,
      matricula,
      setor,
      funcao,
      admissao,
      status: status || 'ativo',
      CompanyId: company.id
    });

    return res.status(201).json({
      success: true,
      data: newEmployee
    });
  } catch (error) {
    next(error);
  }
};

// Update employee
exports.updateEmployee = async (req, res, next) => {
  try {
    const { name, matricula, setor, funcao, admissao, status } = req.body;
    const employeeId = req.params.id;

    // Find the employee
    const employee = await Employee.findByPk(employeeId);
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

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

    // Update employee
    const updateData = {};
    if (name) updateData.name = name;
    if (matricula) updateData.matricula = matricula;
    if (setor) updateData.setor = setor;
    if (funcao) updateData.funcao = funcao;
    if (admissao) updateData.admissao = admissao;
    if (status) updateData.status = status;

    await employee.update(updateData);

    // Create a history record for this update
    await sequelize.models.EmployeeHistory.create({
      employeeId: employee.id,
      changes: JSON.stringify(updateData),
      updatedBy: req.user.id,
      updatedAt: new Date()
    });

    return res.status(200).json({
      success: true,
      data: employee
    });
  } catch (error) {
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

    await employee.destroy();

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