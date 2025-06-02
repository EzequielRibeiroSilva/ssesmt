'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class EnhancedSignature extends Model {
    static associate(models) {
      // Relacionamentos
      EnhancedSignature.belongsTo(models.EquipmentDelivery, {
        foreignKey: 'documentId',
        as: 'document'
      });
      
      EnhancedSignature.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user'
      });
      
      EnhancedSignature.belongsTo(models.Employee, {
        foreignKey: 'employeeId',
        as: 'employee'
      });
    }

    // Métodos de instância
    async verifyIntegrity() {
      const IntegrityService = require('../services/integrityService');
      return await IntegrityService.verifySignature(this);
    }

    async updateVerificationCount() {
      this.verificationCount += 1;
      this.lastVerification = new Date();
      await this.save();
    }

    // Getters para facilitar acesso aos dados JSONB
    get timestampUTC() {
      return this.timestampData?.utc;
    }

    get timestampLocal() {
      return this.timestampData?.local;
    }

    get coordinates() {
      return {
        latitude: this.geolocationData?.latitude,
        longitude: this.geolocationData?.longitude
      };
    }

    get address() {
      return this.geolocationData?.address;
    }

    get deviceFingerprint() {
      return this.contextMetadata?.device?.fingerprint;
    }

    get ipAddress() {
      return this.contextMetadata?.network?.ip_address;
    }

    get documentHash() {
      return this.integrityData?.document_hash;
    }

    get signatureHash() {
      return this.integrityData?.signature_hash;
    }

    get isVerified() {
      return this.status === 'verified';
    }

    get isTampered() {
      return this.status === 'tampered';
    }

    get confidenceScore() {
      return this.integrityData?.confidence_score || 0;
    }

    // Método para exportar dados para verificação
    toVerificationData() {
      return {
        id: this.id,
        documentId: this.documentId,
        userId: this.userId,
        employeeId: this.employeeId,
        signatureImage: this.signatureImage,
        signatureType: this.signatureType,
        timestamp: this.timestampData,
        geolocation: this.geolocationData,
        context: this.contextMetadata,
        integrity: this.integrityData,
        status: this.status,
        verificationCount: this.verificationCount,
        lastVerification: this.lastVerification,
        createdAt: this.createdAt
      };
    }

    // Método para gerar certificado de autenticidade
    generateAuthenticityData() {
      return {
        signature_id: this.id,
        document_type: 'EPI Delivery Form',
        signer: {
          employee_id: this.employeeId,
          user_id: this.userId
        },
        timestamp: {
          signed_at: this.timestampUTC,
          timezone: this.timestampData?.timezone,
          precision: 'milliseconds'
        },
        location: {
          coordinates: this.coordinates,
          address: this.address,
          within_work_area: this.geolocationData?.validation?.within_work_area
        },
        integrity: {
          document_hash: this.documentHash,
          signature_hash: this.signatureHash,
          status: this.status,
          confidence_score: this.confidenceScore
        },
        verification: {
          count: this.verificationCount,
          last_verified: this.lastVerification
        }
      };
    }
  }

  EnhancedSignature.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    documentId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'document_id'
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'user_id'
    },
    employeeId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'employee_id'
    },
    signatureImage: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'signature_image'
    },
    signatureType: {
      type: DataTypes.ENUM('delivery', 'return', 'training', 'incident'),
      allowNull: false,
      defaultValue: 'delivery',
      field: 'signature_type'
    },
    timestampData: {
      type: DataTypes.JSONB,
      allowNull: false,
      field: 'timestamp_data'
    },
    geolocationData: {
      type: DataTypes.JSONB,
      allowNull: true,
      field: 'geolocation_data'
    },
    contextMetadata: {
      type: DataTypes.JSONB,
      allowNull: false,
      field: 'context_metadata'
    },
    integrityData: {
      type: DataTypes.JSONB,
      allowNull: false,
      field: 'integrity_data'
    },
    verificationCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: 'verification_count'
    },
    lastVerification: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'last_verification'
    },
    status: {
      type: DataTypes.ENUM('pending', 'verified', 'tampered', 'suspicious'),
      allowNull: false,
      defaultValue: 'pending'
    }
  }, {
    sequelize,
    modelName: 'EnhancedSignature',
    tableName: 'EnhancedSignatures',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return EnhancedSignature;
};
