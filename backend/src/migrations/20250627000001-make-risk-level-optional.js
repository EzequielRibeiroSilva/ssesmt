'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    try {
      // Remover a restrição NOT NULL da coluna riskLevel
      await queryInterface.sequelize.query(`
        ALTER TABLE "Functions"
        ALTER COLUMN "riskLevel" DROP NOT NULL
      `);

      // Remover o valor padrão
      await queryInterface.sequelize.query(`
        ALTER TABLE "Functions"
        ALTER COLUMN "riskLevel" DROP DEFAULT
      `);

      console.log('✅ Campo riskLevel alterado para opcional com sucesso');
    } catch (error) {
      console.error('❌ Erro ao alterar campo riskLevel:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    try {
      // Primeiro, definir um valor padrão para registros com NULL
      await queryInterface.sequelize.query(`
        UPDATE "Functions"
        SET "riskLevel" = 'médio'
        WHERE "riskLevel" IS NULL
      `);

      // Adicionar valor padrão
      await queryInterface.sequelize.query(`
        ALTER TABLE "Functions"
        ALTER COLUMN "riskLevel" SET DEFAULT 'médio'
      `);

      // Adicionar restrição NOT NULL
      await queryInterface.sequelize.query(`
        ALTER TABLE "Functions"
        ALTER COLUMN "riskLevel" SET NOT NULL
      `);

      console.log('✅ Campo riskLevel revertido para obrigatório com sucesso');
    } catch (error) {
      console.error('❌ Erro ao reverter campo riskLevel:', error);
      throw error;
    }
  }
};
