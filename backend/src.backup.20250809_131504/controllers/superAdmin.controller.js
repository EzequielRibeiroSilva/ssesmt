const { User, Company } = require('../models');
const bcrypt = require('bcrypt');
const { isSuperAdmin } = require('../middleware/superAdmin.middleware');

/**
 * Listar todos os usuários MASTER
 */
exports.getAllMasterUsers = async (req, res, next) => {
  try {
    const masterUsers = await User.findAll({
      where: { 
        type: 'master'
      },
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Company,
          attributes: ['id', 'name', 'cnpj', 'status']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Adicionar informação se é Super Admin
    const usersWithSuperAdminFlag = masterUsers.map(user => {
      const userData = user.toJSON();
      userData.isSuperAdmin = isSuperAdmin(userData.email);
      return userData;
    });

    return res.status(200).json({
      success: true,
      count: masterUsers.length,
      data: usersWithSuperAdminFlag
    });
  } catch (error) {
    console.error('❌ Erro ao listar usuários MASTER:', error);
    next(error);
  }
};

/**
 * Criar novo usuário MASTER
 */
exports.createMasterUser = async (req, res, next) => {
  try {
    const { 
      name, 
      email, 
      password, 
      phone, 
      address, 
      companyName, 
      cnpj,
      accountType = 'multi',
      unitLimit = 50
    } = req.body;

    // Validações básicas
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nome, email e senha são obrigatórios'
      });
    }

    // Verificar se o email já existe
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Já existe um usuário com este email'
      });
    }

    // Criar usuário MASTER
    const newMasterUser = await User.create({
      name,
      email,
      password, // Será hasheada automaticamente pelo hook
      phone,
      address,
      type: 'master',
      status: 'ativo',
      accountType,
      unitLimit,
      isActive: true
    });

    // Criar empresa para o usuário MASTER
    const defaultCompanyName = companyName || `${name} - Empresa`;
    const cleanCnpj = cnpj ? cnpj.replace(/[^\d]/g, '') : `${Math.floor(Math.random() * 90000000000000) + 10000000000000}`;

    await Company.create({
      name: defaultCompanyName,
      cnpj: cleanCnpj,
      status: 'ativo',
      UserId: newMasterUser.id
    });

    // Buscar usuário criado com empresa
    const masterUserWithCompany = await User.findByPk(newMasterUser.id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Company,
          attributes: ['id', 'name', 'cnpj', 'status']
        }
      ]
    });

    // Log de auditoria
    console.log(`✅ Usuário MASTER criado por ${req.user.email}: ${email}`);

    return res.status(201).json({
      success: true,
      message: 'Usuário MASTER criado com sucesso',
      data: masterUserWithCompany
    });
  } catch (error) {
    console.error('❌ Erro ao criar usuário MASTER:', error);
    next(error);
  }
};

/**
 * Atualizar usuário MASTER
 */
exports.updateMasterUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { 
      name, 
      email, 
      password, 
      phone, 
      address, 
      status,
      accountType,
      unitLimit,
      companyName,
      cnpj
    } = req.body;

    // Buscar usuário
    const masterUser = await User.findByPk(id);
    if (!masterUser) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Verificar se é usuário MASTER
    if (masterUser.type !== 'master') {
      return res.status(400).json({
        success: false,
        message: 'Apenas usuários MASTER podem ser editados por esta funcionalidade'
      });
    }

    // Preparar dados para atualização
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (address !== undefined) updateData.address = address;
    if (status !== undefined) updateData.status = status;
    if (accountType !== undefined) updateData.accountType = accountType;
    if (unitLimit !== undefined) updateData.unitLimit = unitLimit;
    
    // Hash da senha se fornecida
    if (password) {
      updateData.password = password; // Será hasheada pelo hook
    }

    // Atualizar usuário
    await masterUser.update(updateData);

    // Atualizar empresa se dados fornecidos
    if (companyName !== undefined || cnpj !== undefined) {
      const companyUpdateData = {};
      if (companyName !== undefined) companyUpdateData.name = companyName;
      if (cnpj !== undefined) companyUpdateData.cnpj = cnpj.replace(/[^\d]/g, '');

      await Company.update(companyUpdateData, {
        where: { UserId: id }
      });
    }

    // Buscar usuário atualizado
    const updatedUser = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Company,
          attributes: ['id', 'name', 'cnpj', 'status']
        }
      ]
    });

    // Log de auditoria
    console.log(`✅ Usuário MASTER atualizado por ${req.user.email}: ${updatedUser.email}`);

    return res.status(200).json({
      success: true,
      message: 'Usuário MASTER atualizado com sucesso',
      data: updatedUser
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar usuário MASTER:', error);
    next(error);
  }
};

/**
 * Desativar usuário MASTER
 */
exports.deactivateMasterUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Buscar usuário
    const masterUser = await User.findByPk(id);
    if (!masterUser) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Verificar se é usuário MASTER
    if (masterUser.type !== 'master') {
      return res.status(400).json({
        success: false,
        message: 'Apenas usuários MASTER podem ser desativados por esta funcionalidade'
      });
    }

    // Verificar se não é Super Admin (não pode desativar Super Admins)
    if (isSuperAdmin(masterUser.email)) {
      return res.status(403).json({
        success: false,
        message: 'Super Admins não podem ser desativados'
      });
    }

    // Desativar usuário
    await masterUser.update({
      status: 'inativo',
      isActive: false
    });

    // Log de auditoria
    console.log(`⚠️ Usuário MASTER desativado por ${req.user.email}: ${masterUser.email}`);

    return res.status(200).json({
      success: true,
      message: 'Usuário MASTER desativado com sucesso'
    });
  } catch (error) {
    console.error('❌ Erro ao desativar usuário MASTER:', error);
    next(error);
  }
};
