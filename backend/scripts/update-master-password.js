#!/usr/bin/env node

/**
 * Script para atualizar a senha do usuário master
 */

require('dotenv').config();
const bcrypt = require('bcrypt');
const { sequelize, User } = require('../src/models');

async function updateMasterPassword() {
  try {
    console.log('🔄 Conectando ao banco de dados...');
    await sequelize.authenticate();
    console.log('✅ Conectado ao banco de dados');

    // Buscar usuário master
    const masterUser = await User.findOne({
      where: { 
        email: 'admin@ssesmt.com',
        type: 'master'
      }
    });

    if (!masterUser) {
      console.log('❌ Usuário master não encontrado');
      process.exit(1);
    }

    console.log('👤 Usuário master encontrado:', masterUser.email);

    // Nova senha
    const newPassword = 'Admin123!';
    console.log('🔑 Atualizando senha para:', newPassword);

    // Hash da nova senha
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Atualizar no banco
    await masterUser.update({
      password: hashedPassword
    });

    console.log('✅ Senha do usuário master atualizada com sucesso!');
    console.log('📧 Email:', masterUser.email);
    console.log('🔑 Nova senha:', newPassword);

    // Testar a nova senha
    const isValid = await bcrypt.compare(newPassword, hashedPassword);
    console.log('🧪 Teste de validação:', isValid ? '✅ SUCESSO' : '❌ FALHA');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao atualizar senha:', error);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  updateMasterPassword();
}

module.exports = updateMasterPassword;
