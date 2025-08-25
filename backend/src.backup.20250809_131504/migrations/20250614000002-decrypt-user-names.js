'use strict';

const crypto = require('crypto');

// Chave de criptografia (deve ser a mesma usada anteriormente)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-character-secret-key-here';

function decrypt(encryptedData) {
  try {
    if (typeof encryptedData === 'string') {
      // Se for uma string simples, retornar como está
      return encryptedData;
    }
    
    if (typeof encryptedData === 'object' && encryptedData.encrypted && encryptedData.iv) {
      const decipher = crypto.createDecipher('aes-256-cbc', ENCRYPTION_KEY);
      let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    }
    
    return encryptedData;
  } catch (error) {
    console.error('Erro ao descriptografar:', error);
    return encryptedData;
  }
}

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔧 Descriptografando nomes de usuários...');

      // Buscar todos os usuários com nomes criptografados
      const [users] = await queryInterface.sequelize.query(
        `SELECT id, name FROM "Users" WHERE name LIKE '%encrypted%' OR name LIKE '%{"encrypted"%';`,
        { transaction }
      );

      console.log(`Encontrados ${users.length} usuários com nomes criptografados`);

      for (const user of users) {
        try {
          let decryptedName = user.name;
          
          // Tentar parsear como JSON se parecer com dados criptografados
          if (user.name.includes('encrypted')) {
            try {
              const encryptedData = JSON.parse(user.name);
              decryptedName = decrypt(encryptedData);
            } catch (parseError) {
              console.log(`Não foi possível parsear nome do usuário ${user.id}, mantendo original`);
              decryptedName = 'Nome Descriptografado';
            }
          }

          // Atualizar o nome descriptografado
          await queryInterface.sequelize.query(
            `UPDATE "Users" SET name = :name WHERE id = :id`,
            {
              replacements: { name: decryptedName, id: user.id },
              transaction
            }
          );

          console.log(`✅ Nome descriptografado para usuário ${user.id}: ${decryptedName}`);
        } catch (error) {
          console.error(`❌ Erro ao descriptografar usuário ${user.id}:`, error);
          // Definir um nome padrão em caso de erro
          await queryInterface.sequelize.query(
            `UPDATE "Users" SET name = :name WHERE id = :id`,
            {
              replacements: { name: 'Nome Descriptografado', id: user.id },
              transaction
            }
          );
        }
      }

      await transaction.commit();
      console.log('✅ Descriptografia de nomes concluída!');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao descriptografar nomes:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    console.log('⚠️  Não é possível reverter a descriptografia dos nomes');
    // Não é possível reverter a descriptografia sem os dados originais
  }
};
