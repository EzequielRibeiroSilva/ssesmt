const { User } = require('../models');
const AuditService = require('../services/auditService');
const bcrypt = require('bcrypt');

// Obter dados do perfil do usuário
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] } // Não retornar senha
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Erro ao buscar perfil:', error);
    next(error);
  }
};

// Atualizar dados do perfil (exceto senha)
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    const userId = req.user.id;

    // Validações básicas (mais flexíveis)
    if (name && name.trim().length > 0 && name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Nome deve ter pelo menos 2 caracteres'
      });
    }

    if (phone && phone.trim().length > 0 && phone.trim().length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Telefone deve ter pelo menos 8 dígitos'
      });
    }

    // Buscar usuário
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Atualizar apenas campos fornecidos
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (phone !== undefined) updateData.phone = phone.trim();
    if (address !== undefined) updateData.address = address.trim();

    await user.update(updateData);

    // Retornar dados atualizados (sem senha)
    const updatedUser = await User.findByPk(userId, {
      attributes: { exclude: ['password'] }
    });

    return res.status(200).json({
      success: true,
      message: 'Perfil atualizado com sucesso',
      data: updatedUser
    });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    next(error);
  }
};

// Atualizar senha
exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    const userId = req.user.id;

    // Validações
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Todos os campos de senha são obrigatórios'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Nova senha e confirmação não coincidem'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Nova senha deve ter pelo menos 6 caracteres'
      });
    }

    // Buscar usuário
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Verificar senha atual
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Senha atual incorreta'
      });
    }

    // Atualizar senha (o hook beforeUpdate irá criptografar automaticamente)
    await user.update({ password: newPassword });

    // Log auditoria - mudança de senha
    await AuditService.log({
      user: req.user,
      action: 'PASSWORD_CHANGE',
      resourceType: 'USER',
      resourceId: user.id,
      resourceName: user.email,
      description: `Senha alterada pelo usuário ${user.email}`,
      newValues: { passwordChanged: true, timestamp: new Date() },
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Senha atualizada com sucesso'
    });
  } catch (error) {
    console.error("Erro de segurança - detalhes removidos");
    next(error);
  }
};

// Atualizar avatar via upload de arquivo
exports.updateAvatar = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Verificar se arquivo foi enviado
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Nenhum arquivo de imagem foi enviado'
      });
    }

    // Buscar usuário
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Remover avatar anterior se existir
    if (user.avatar) {
      const fs = require('fs');
      const path = require('path');
      const oldAvatarPath = path.join(__dirname, '../../uploads/avatars', path.basename(user.avatar));
      if (fs.existsSync(oldAvatarPath)) {
        fs.unlinkSync(oldAvatarPath);
      }
    }

    // Gerar URL completa do novo avatar
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:5002';
    const avatarUrl = `${backendUrl}/uploads/avatars/${req.file.filename}`;

    // Atualizar avatar no banco
    await user.update({ avatar: avatarUrl });

    // Retornar dados atualizados (sem senha)
    const updatedUser = await User.findByPk(userId, {
      attributes: { exclude: ['password'] }
    });

    return res.status(200).json({
      success: true,
      message: 'Avatar atualizado com sucesso',
      data: updatedUser
    });
  } catch (error) {
    console.error('Erro ao atualizar avatar:', error);
    next(error);
  }
};


