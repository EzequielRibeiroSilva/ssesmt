'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Criar tabela de setores
    await queryInterface.createTable('Sectors', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'Nome do setor (ex: Produção, Administrativo, Manutenção)'
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Descrição detalhada do setor'
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Indica se o setor está ativo'
      },
      companyId: {
        type: Sequelize.UUID,
        allowNull: false,
        comment: 'ID da empresa proprietária do setor',
        references: {
          model: 'Companies',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // Criar índices
    await queryInterface.addIndex('Sectors', ['companyId'], {
      name: 'idx_sectors_company_id'
    });

    await queryInterface.addIndex('Sectors', ['isActive'], {
      name: 'idx_sectors_is_active'
    });

    await queryInterface.addIndex('Sectors', ['name', 'companyId'], {
      unique: true,
      name: 'idx_sectors_name_company'
    });

    // Adicionar campo sectorId na tabela Employees
    await queryInterface.addColumn('Employees', 'sectorId', {
      type: Sequelize.UUID,
      allowNull: true,
      comment: 'ID do setor estruturado do colaborador',
      references: {
        model: 'Sectors',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    // Criar índice para sectorId em Employees
    await queryInterface.addIndex('Employees', ['sectorId'], {
      name: 'idx_employees_sector_id'
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remover índice e coluna sectorId de Employees
    await queryInterface.removeIndex('Employees', 'idx_employees_sector_id');
    await queryInterface.removeColumn('Employees', 'sectorId');

    // Remover índices da tabela Sectors
    await queryInterface.removeIndex('Sectors', 'idx_sectors_name_company');
    await queryInterface.removeIndex('Sectors', 'idx_sectors_is_active');
    await queryInterface.removeIndex('Sectors', 'idx_sectors_company_id');

    // Remover tabela Sectors
    await queryInterface.dropTable('Sectors');
  }
};
