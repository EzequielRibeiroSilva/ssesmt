const { QueryInterface, DataTypes } = require('sequelize');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // First, update any existing 'inativo' records to 'desligado'
    await queryInterface.sequelize.query(`
      UPDATE "Employees" 
      SET status = 'desligado' 
      WHERE status = 'inativo';
    `);

    // Drop the old enum type and create a new one
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_Employees_status" RENAME TO "enum_Employees_status_old";
    `);

    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_Employees_status" AS ENUM('ativo', 'afastado', 'desligado');
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE "Employees" 
      ALTER COLUMN status TYPE "enum_Employees_status" 
      USING status::text::"enum_Employees_status";
    `);

    await queryInterface.sequelize.query(`
      DROP TYPE "enum_Employees_status_old";
    `);
  },

  down: async (queryInterface, Sequelize) => {
    // Revert back to the old enum
    await queryInterface.sequelize.query(`
      UPDATE "Employees" 
      SET status = 'inativo' 
      WHERE status IN ('afastado', 'desligado');
    `);

    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_Employees_status" RENAME TO "enum_Employees_status_old";
    `);

    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_Employees_status" AS ENUM('ativo', 'inativo');
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE "Employees" 
      ALTER COLUMN status TYPE "enum_Employees_status" 
      USING status::text::"enum_Employees_status";
    `);

    await queryInterface.sequelize.query(`
      DROP TYPE "enum_Employees_status_old";
    `);
  }
};
