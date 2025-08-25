const { Company, User } = require('../models');

// Get all companies (master only)
exports.getAllCompanies = async (req, res, next) => {
  try {
    const companies = await Company.findAll({
      include: [
        {
          model: User,
          attributes: ['id', 'email', 'type', 'status']
        }
      ]
    });

    return res.status(200).json({
      success: true,
      count: companies.length,
      data: companies
    });
  } catch (error) {
    next(error);
  }
};

// Get company by ID
exports.getCompanyById = async (req, res, next) => {
  try {
    const company = await Company.findByPk(req.params.id, {
      include: [
        {
          model: User,
          attributes: ['id', 'email', 'type', 'status']
        }
      ]
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Check if user is authorized to view this company
    if (req.user.type !== 'master' && company.UserId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this company'
      });
    }

    return res.status(200).json({
      success: true,
      data: company
    });
  } catch (error) {
    next(error);
  }
};

// Create a new company (master only)
exports.createCompany = async (req, res, next) => {
  try {
    const { name, cnpj, userId, status } = req.body;

    // Check if company with this CNPJ already exists
    const existingCompany = await Company.findOne({ where: { cnpj } });
    if (existingCompany) {
      return res.status(400).json({
        success: false,
        message: 'Company with this CNPJ already exists'
      });
    }

    // If userId is provided, check if user exists
    if (userId) {
      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
    }

    // Create new company
    const newCompany = await Company.create({
      name,
      cnpj,
      UserId: userId,
      status: status || 'ativo'
    });

    return res.status(201).json({
      success: true,
      data: newCompany
    });
  } catch (error) {
    next(error);
  }
};

// Update company
exports.updateCompany = async (req, res, next) => {
  try {
    const { name, cnpj, status } = req.body;
    const companyId = req.params.id;

    // Find the company
    const company = await Company.findByPk(companyId);
    
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Check if user is authorized to update this company
    if (req.user.type !== 'master' && company.UserId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this company'
      });
    }

    // Check if updating CNPJ to one that already exists
    if (cnpj && cnpj !== company.cnpj) {
      const existingCompany = await Company.findOne({ where: { cnpj } });
      if (existingCompany) {
        return res.status(400).json({
          success: false,
          message: 'Company with this CNPJ already exists'
        });
      }
    }

    // Update company
    const updateData = {};
    if (name) updateData.name = name;
    if (cnpj) updateData.cnpj = cnpj;
    if (status) updateData.status = status;

    await company.update(updateData);

    return res.status(200).json({
      success: true,
      data: company
    });
  } catch (error) {
    next(error);
  }
};

// Delete company (master only)
exports.deleteCompany = async (req, res, next) => {
  try {
    const company = await Company.findByPk(req.params.id);
    
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    await company.destroy();

    return res.status(200).json({
      success: true,
      message: 'Company deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};