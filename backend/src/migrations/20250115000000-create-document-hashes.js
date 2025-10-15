'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔐 Criando tabela DocumentHashes para validação de documentos assinados...');
      
      await queryInterface.createTable('DocumentHashes', {
        id: {
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4,
          primaryKey: true,
          allowNull: false,
          comment: 'ID único do hash do documento'
        },
        hash: {
          type: Sequelize.STRING(64),
          allowNull: false,
          unique: true,
          comment: 'Hash SHA-256 do documento original (antes da assinatura)'
        },
        documentType: {
          type: Sequelize.ENUM('EPI_FORM', 'TRAINING_CERTIFICATE', 'ASO_REPORT', 'PGR_DOCUMENT', 'PCMSO_DOCUMENT', 'OTHER'),
          allowNull: false,
          comment: 'Tipo do documento para categorização'
        },
        employeeId: {
          type: Sequelize.UUID,
          allowNull: false,
          comment: 'ID do funcionário relacionado ao documento',
          references: {
            model: 'Employees',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },
        companyId: {
          type: Sequelize.UUID,
          allowNull: false,
          comment: 'ID da empresa proprietária do documento',
          references: {
            model: 'Companies',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },
        fileName: {
          type: Sequelize.STRING(255),
          allowNull: true,
          comment: 'Nome original do arquivo PDF'
        },
        fileSize: {
          type: Sequelize.INTEGER,
          allowNull: true,
          comment: 'Tamanho do arquivo em bytes'
        },
        metadata: {
          type: Sequelize.JSONB,
          allowNull: true,
          comment: 'Metadados adicionais do documento (JSON)'
        },
        validationCode: {
          type: Sequelize.STRING(32),
          allowNull: true,
          unique: true,
          comment: 'Código público para validação do documento'
        },
        signedAt: {
          type: Sequelize.DATE,
          allowNull: true,
          comment: 'Data e hora da assinatura digital'
        },
        signerInfo: {
          type: Sequelize.JSONB,
          allowNull: true,
          comment: 'Informações do certificado usado na assinatura'
        },
        isValid: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          comment: 'Indica se o documento ainda é válido'
        },
        createdAt: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
          comment: 'Data de criação do registro'
        },
        updatedAt: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
          comment: 'Data da última atualização'
        }
      }, { 
        transaction,
        comment: 'Tabela para armazenamento de hashes de documentos assinados digitalmente'
      });

      // Criar índices para otimização de consultas
      await queryInterface.addIndex('DocumentHashes', ['hash'], {
        unique: true,
        name: 'document_hashes_hash_unique',
        transaction
      });

      await queryInterface.addIndex('DocumentHashes', ['validationCode'], {
        unique: true,
        name: 'document_hashes_validation_code_unique',
        transaction
      });

      await queryInterface.addIndex('DocumentHashes', ['employeeId'], {
        name: 'document_hashes_employee_id_idx',
        transaction
      });

      await queryInterface.addIndex('DocumentHashes', ['companyId'], {
        name: 'document_hashes_company_id_idx',
        transaction
      });

      await queryInterface.addIndex('DocumentHashes', ['documentType'], {
        name: 'document_hashes_document_type_idx',
        transaction
      });

      await queryInterface.addIndex('DocumentHashes', ['createdAt'], {
        name: 'document_hashes_created_at_idx',
        transaction
      });

      await queryInterface.addIndex('DocumentHashes', ['isValid'], {
        name: 'document_hashes_is_valid_idx',
        transaction
      });

      // Índice composto para consultas de validação
      await queryInterface.addIndex('DocumentHashes', ['documentType', 'isValid', 'createdAt'], {
        name: 'document_hashes_validation_composite_idx',
        transaction
      });

      await transaction.commit();
      console.log('✅ Tabela DocumentHashes criada com sucesso!');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao criar tabela DocumentHashes:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🗑️ Removendo tabela DocumentHashes...');
      
      // Remover índices primeiro
      await queryInterface.removeIndex('DocumentHashes', 'document_hashes_validation_composite_idx', { transaction });
      await queryInterface.removeIndex('DocumentHashes', 'document_hashes_is_valid_idx', { transaction });
      await queryInterface.removeIndex('DocumentHashes', 'document_hashes_created_at_idx', { transaction });
      await queryInterface.removeIndex('DocumentHashes', 'document_hashes_document_type_idx', { transaction });
      await queryInterface.removeIndex('DocumentHashes', 'document_hashes_company_id_idx', { transaction });
      await queryInterface.removeIndex('DocumentHashes', 'document_hashes_employee_id_idx', { transaction });
      await queryInterface.removeIndex('DocumentHashes', 'document_hashes_validation_code_unique', { transaction });
      await queryInterface.removeIndex('DocumentHashes', 'document_hashes_hash_unique', { transaction });
      
      // Remover tabela
      await queryInterface.dropTable('DocumentHashes', { transaction });
      
      await transaction.commit();
      console.log('✅ Tabela DocumentHashes removida com sucesso!');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao remover tabela DocumentHashes:', error);
      throw error;
    }
  }
};
