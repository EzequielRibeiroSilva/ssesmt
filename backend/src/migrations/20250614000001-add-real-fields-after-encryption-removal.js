'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      console.log('🔧 Adicionando campos reais após remoção da criptografia...');

      // Função para verificar se coluna existe
      const columnExists = async (tableName, columnName) => {
        const [results] = await queryInterface.sequelize.query(
          `SELECT column_name FROM information_schema.columns WHERE table_name = '${tableName}' AND column_name = '${columnName}';`,
          { transaction }
        );
        return results.length > 0;
      };

      // Adicionar campos reais para Employees
      if (!(await columnExists('Employees', 'cpf'))) {
        await queryInterface.addColumn('Employees', 'cpf', {
          type: Sequelize.STRING,
          allowNull: true,
          comment: 'CPF do colaborador'
        }, { transaction });
      }

      if (!(await columnExists('Employees', 'phone'))) {
        await queryInterface.addColumn('Employees', 'phone', {
          type: Sequelize.STRING,
          allowNull: true,
          comment: 'Telefone do colaborador'
        }, { transaction });
      }

      if (!(await columnExists('Employees', 'address'))) {
        await queryInterface.addColumn('Employees', 'address', {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Endereço do colaborador'
        }, { transaction });
      }

      // Email já existe, não precisa adicionar

      // Adicionar campos reais para Companies
      if (!(await columnExists('Companies', 'phone'))) {
        await queryInterface.addColumn('Companies', 'phone', {
          type: Sequelize.STRING,
          allowNull: true,
          comment: 'Telefone da empresa'
        }, { transaction });
      }

      if (!(await columnExists('Companies', 'address'))) {
        await queryInterface.addColumn('Companies', 'address', {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Endereço da empresa'
        }, { transaction });
      }

      if (!(await columnExists('Companies', 'email'))) {
        await queryInterface.addColumn('Companies', 'email', {
          type: Sequelize.STRING,
          allowNull: true,
          comment: 'Email da empresa'
        }, { transaction });
      }

      // Adicionar campos reais para Units
      if (!(await columnExists('Units', 'phone'))) {
        await queryInterface.addColumn('Units', 'phone', {
          type: Sequelize.STRING,
          allowNull: true,
          comment: 'Telefone da unidade'
        }, { transaction });
      }

      if (!(await columnExists('Units', 'address'))) {
        await queryInterface.addColumn('Units', 'address', {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Endereço da unidade'
        }, { transaction });
      }

      if (!(await columnExists('Units', 'email'))) {
        await queryInterface.addColumn('Units', 'email', {
          type: Sequelize.STRING,
          allowNull: true,
          comment: 'Email da unidade'
        }, { transaction });
      }

      await transaction.commit();
      console.log('✅ Campos reais adicionados com sucesso!');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao adicionar campos reais:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔧 Removendo campos reais...');

      // Remover campos de Employees
      await queryInterface.removeColumn('Employees', 'cpf', { transaction });
      await queryInterface.removeColumn('Employees', 'phone', { transaction });
      await queryInterface.removeColumn('Employees', 'address', { transaction });
      await queryInterface.removeColumn('Employees', 'email', { transaction });

      // Remover campos de Companies
      await queryInterface.removeColumn('Companies', 'phone', { transaction });
      await queryInterface.removeColumn('Companies', 'address', { transaction });
      await queryInterface.removeColumn('Companies', 'email', { transaction });

      // Remover campos de Units
      await queryInterface.removeColumn('Units', 'phone', { transaction });
      await queryInterface.removeColumn('Units', 'address', { transaction });
      await queryInterface.removeColumn('Units', 'email', { transaction });

      await transaction.commit();
      console.log('✅ Campos reais removidos com sucesso!');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao remover campos reais:', error);
      throw error;
    }
  }
};
