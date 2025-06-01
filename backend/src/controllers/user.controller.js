const { User, Company } = require('../models');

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
    const { email, password, type, status, companyName, cnpj } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Create new user
    const newUser = await User.create({
      email,
      password,
      type: type || 'common',
      status: status || 'ativo'
    });

    // If user is common type, create a company for them
    if ((type || 'common') === 'common') {
      const defaultCompanyName = companyName || `Empresa ${newUser.email.split('@')[0]}`;
      const defaultCnpj = cnpj || `${Math.floor(Math.random() * 90000000000000) + 10000000000000}`;

      await Company.create({
        name: defaultCompanyName,
        cnpj: defaultCnpj,
        status: 'ativo',
        UserId: newUser.id
      });
    }

    return res.status(201).json({
      success: true,
      data: {
        id: newUser.id,
        email: newUser.email,
        type: newUser.type,
        status: newUser.status
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get all users (master only)
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      include: [{ model: Company }]
    });

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users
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
    const { email, password, type, status } = req.body;
    const updateData = {};

    if (email) updateData.email = email;
    if (password) updateData.password = password;
    if (type) updateData.type = type;
    if (status) updateData.status = status;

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

    const updatedUser = await User.findByPk(req.params.id, {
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