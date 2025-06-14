'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔧 Substituindo nomes criptografados por nomes padrão...');

      // Buscar todos os usuários com nomes criptografados
      const [users] = await queryInterface.sequelize.query(
        `SELECT id, name, email FROM "Users" WHERE name LIKE '%encrypted%' OR name LIKE '%{"encrypted"%';`,
        { transaction }
      );

      console.log(`Encontrados ${users.length} usuários com nomes criptografados`);

      for (let i = 0; i < users.length; i++) {
        const user = users[i];
        let newName = `Auxiliar ${i + 1}`;
        
        // Tentar extrair nome do email se possível
        if (user.email) {
          const emailPart = user.email.split('@')[0];
          if (emailPart && emailPart !== 'auxiliar') {
            newName = emailPart.charAt(0).toUpperCase() + emailPart.slice(1);
          }
        }

        // Atualizar o nome
        await queryInterface.sequelize.query(
          `UPDATE "Users" SET name = ? WHERE id = ?`,
          {
            replacements: [newName, user.id],
            transaction
          }
        );

        console.log(`✅ Nome atualizado para usuário ${user.id}: ${newName}`);
      }

      await transaction.commit();
      console.log('✅ Substituição de nomes criptografados concluída!');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao substituir nomes criptografados:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    console.log('⚠️  Não é possível reverter a substituição dos nomes');
    // Não é possível reverter sem os dados originais
  }
};
