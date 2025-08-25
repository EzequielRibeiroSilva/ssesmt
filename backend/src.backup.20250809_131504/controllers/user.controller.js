const { User, Company, Unit, Employee } = require('../models');
const AuditService = require('../services/auditService');

// Get current user profile
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [{ model: Company }],
      attributes: { exclude: ['password'] }
    });

    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// Update user profile
exports.updateProfile = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const updateData = {};

    if (email) updateData.email = email;
    if (password) updateData.password = password;

    await User.update(updateData, {
      where: { id: req.user.id },
      individualHooks: true // Ensure password hashing hooks run
    });

    const updatedUser = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });

    return res.status(200).json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

// Create a new user (master only)
exports.createUser = async (req, res, next) => {
  try {
    console.log('=== CREATE USER REQUEST ===');
    console.log('Request body:', req.body);
    const { email, password, type, status, companyName, cnpj, accountType, unitLimit } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Validar accountType e unitLimit
    const finalAccountType = accountType || 'simple';
    let finalUnitLimit = unitLimit || 1;

    // Se for conta simples, forçar limite 1
    if (finalAccountType === 'simple') {
      finalUnitLimit = 1;
    }

    // Se for conta multi, garantir limite mínimo de 2
    if (finalAccountType === 'multi' && finalUnitLimit < 2) {
      finalUnitLimit = 5; // Padrão para contas multi
    }

    // Create new user
    const newUser = await User.create({
      email,
      password,
      type: type || 'common',
      status: status || 'ativo',
      accountType: finalAccountType,
      unitLimit: finalUnitLimit
    });

    // If user is common type, create a company for them (but NO default unit)
    if ((type || 'common') === 'common') {
      const defaultCompanyName = companyName || `Empresa ${newUser.email.split('@')[0]}`;
      // Limpar CNPJ removendo formatação
      const cleanCnpj = cnpj ? cnpj.replace(/[^\d]/g, '') : `${Math.floor(Math.random() * 90000000000000) + 10000000000000}`;

      // Create company only - user will create units manually
      await Company.create({
        name: defaultCompanyName,
        cnpj: cleanCnpj,
        status: 'ativo',
        UserId: newUser.id
      });

      // NOTE: No default unit is created here!
      // User must create units manually in the "Unidades" section
      // This ensures proper unit limit counting
    }

    return res.status(201).json({
      success: true,
      data: {
        id: newUser.id,
        email: newUser.email,
        type: newUser.type,
        status: newUser.status,
        accountType: newUser.accountType,
        unitLimit: newUser.unitLimit
      }
    });
  } catch (error) {
    console.error('=== CREATE USER ERROR ===');
    console.error('Error details:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);

    return res.status(500).json({
      success: false,
      message: 'Internal server error: ' + error.message
    });
  }
};

// Get all users (master only)
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Company,
          include: [
            {
              model: Unit,
              as: 'units',
              attributes: ['id', 'name', 'isMainUnit'],
              include: [
                {
                  model: Employee,
                  as: 'employees',
                  attributes: ['id']
                }
              ]
            }
          ]
        }
      ]
    });

    // Processar dados para incluir estatísticas
    const usersWithStats = users.map(user => {
      const userData = user.toJSON();

      if (userData.Company && userData.Company.units) {
        const totalUnits = userData.Company.units.length;
        const totalEmployees = userData.Company.units.reduce((total, unit) => {
          return total + (unit.employees ? unit.employees.length : 0);
        }, 0);

        userData.stats = {
          totalUnits,
          totalEmployees,
          unitsUsed: totalUnits,
          unitsLimit: userData.unitLimit || 1,
          canCreateMoreUnits: totalUnits < (userData.unitLimit || 1)
        };
      } else {
        userData.stats = {
          totalUnits: 0,
          totalEmployees: 0,
          unitsUsed: 0,
          unitsLimit: userData.unitLimit || 1,
          canCreateMoreUnits: true
        };
      }

      return userData;
    });

    return res.status(200).json({
      success: true,
      count: users.length,
      data: usersWithStats
    });
  } catch (error) {
    next(error);
  }
};

// Get user by ID (master only)
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Company }]
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// Update user (master only)
exports.updateUser = async (req, res, next) => {
  try {
    const {
      name, email, phone, address, password, type, status,
      accountType, unitLimit, companyName, cnpj
    } = req.body;

    const updateData = {};

    // Dados pessoais do usuário
    if (name !== undefined) updateData.name = name;
    if (email) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (address !== undefined) updateData.address = address;
    if (password) updateData.password = password;
    if (type) updateData.type = type;
    if (status) updateData.status = status;

    // Validar e atualizar accountType e unitLimit
    if (accountType) {
      updateData.accountType = accountType;

      // Se mudou para simples, forçar limite 1
      if (accountType === 'simple') {
        updateData.unitLimit = 1;
      }
    }

    if (unitLimit && updateData.accountType !== 'simple') {
      // Só permitir alterar unitLimit se não for conta simples
      updateData.unitLimit = unitLimit;
    }

    // Atualizar dados do usuário
    const [updated] = await User.update(updateData, {
      where: { id: req.params.id },
      individualHooks: true // Ensure password hashing hooks run
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Atualizar dados da empresa se fornecidos
    if (companyName !== undefined || cnpj !== undefined) {
      const companyUpdateData = {};
      if (companyName !== undefined) companyUpdateData.name = companyName;
      if (cnpj !== undefined) companyUpdateData.cnpj = cnpj.replace(/[^\d]/g, '');

      await Company.update(companyUpdateData, {
        where: { UserId: req.params.id }
      });
    }

    // Buscar usuário atualizado com dados da empresa
    const updatedUser = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Company }]
    });

    return res.status(200).json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

// Reset user password (master only)
exports.resetPassword = async (req, res, next) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email and new password are required'
      });
    }

    // Find user by email
    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update password
    await User.update(
      { password: newPassword },
      {
        where: { id: user.id },
        individualHooks: true // Ensure password hashing hooks run
      }
    );

    // Log auditoria - reset de senha pelo master
    await AuditService.log({
      user: req.user,
      action: 'PASSWORD_RESET',
      resourceType: 'USER',
      resourceId: user.id,
      resourceName: user.email,
      description: `Senha resetada pelo master ${req.user.email} para usuário ${user.email}`,
      newValues: {
        targetUser: user.email,
        resetBy: req.user.email,
        timestamp: new Date()
      },
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Delete user (master only)
exports.deleteUser = async (req, res, next) => {
  try {
    const deleted = await User.destroy({
      where: { id: req.params.id }
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};