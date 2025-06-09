'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Criar tabela FunctionTraining
    await queryInterface.createTable('FunctionTrainings', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      functionId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Functions',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID da função'
      },
      trainingId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Trainings',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID do treinamento'
      },
      mandatory: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se é obrigatório'
      },
      priority: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
        comment: 'Prioridade'
      },
      validityOverride: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Validade específica em meses'
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Observações'
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se está ativo'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Criar índices
    await queryInterface.addIndex('FunctionTrainings', ['functionId']);
    await queryInterface.addIndex('FunctionTrainings', ['trainingId']);
    await queryInterface.addIndex('FunctionTrainings', ['mandatory']);
    await queryInterface.addIndex('FunctionTrainings', ['priority']);
    await queryInterface.addIndex('FunctionTrainings', ['isActive']);
    
    // Índice único para evitar duplicatas
    await queryInterface.addIndex('FunctionTrainings', ['functionId', 'trainingId'], {
      unique: true,
      name: 'function_training_unique_idx'
    });
    
    // Índice composto para consultas otimizadas
    await queryInterface.addIndex('FunctionTrainings', ['functionId', 'isActive', 'priority'], {
      name: 'function_training_active_priority_idx'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('FunctionTrainings');
  }
};
