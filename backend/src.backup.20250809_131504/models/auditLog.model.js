const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const AuditLog = sequelize.define('AuditLog', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    // Quem fez a ação
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      },
      comment: 'ID do usuário que realizou a ação'
    },
    userEmail: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Email do usuário para facilitar consultas'
    },
    userName: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Nome do usuário no momento da ação'
    },
    // O que foi feito
    action: {
      type: DataTypes.ENUM(
        'LOGIN',
        'LOGOUT',
        'EMPLOYEE_CREATE',
        'EMPLOYEE_UPDATE',
        'EMPLOYEE_DELETE',
        'EMPLOYEE_BULK_IMPORT',
        'EPI_DELIVERY_CREATE',
        'EPI_DELIVERY_UPDATE',
        'EPI_DELIVERY_DELETE',
        'EQUIPMENT_CREATE',
        'EQUIPMENT_UPDATE',
        'EQUIPMENT_DELETE',
        'ALERT_RESOLVE',
        'REPORT_GENERATE',
        'PROFILE_UPDATE',
        'PASSWORD_CHANGE',
        'UNIT_CREATE',
        'UNIT_UPDATE',
        'UNIT_DELETE'
      ),
      allowNull: false,
      comment: 'Tipo de ação realizada'
    },
    // Em qual recurso
    resourceType: {
      type: DataTypes.ENUM(
        'USER',
        'EMPLOYEE',
        'EQUIPMENT',
        'EPI_DELIVERY',
        'ALERT',
        'REPORT',
        'UNIT',
        'SYSTEM'
      ),
      allowNull: false,
      comment: 'Tipo de recurso afetado'
    },
    resourceId: {
      type: DataTypes.UUID,
      allowNull: true,
      comment: 'ID do recurso afetado (se aplicável)'
    },
    resourceName: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Nome/descrição do recurso para facilitar identificação'
    },
    // Detalhes da ação
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: 'Descrição legível da ação realizada'
    },
    // Dados antes e depois (para updates)
    oldValues: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Valores antes da alteração (para updates)'
    },
    newValues: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Valores após a alteração (para updates)'
    },
    // Contexto técnico
    ipAddress: {
      type: DataTypes.INET,
      allowNull: true,
      comment: 'Endereço IP de onde a ação foi realizada'
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'User agent do navegador'
    },
    // Contexto de negócio
    companyId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Companies',
        key: 'id'
      },
      comment: 'Empresa relacionada à ação'
    },
    unitId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Units',
        key: 'id'
      },
      comment: 'Unidade relacionada à ação'
    },
    // Metadados
    success: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Se a ação foi bem-sucedida'
    },
    errorMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Mensagem de erro se a ação falhou'
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Duração da operação em milissegundos'
    }
  }, {
    tableName: 'AuditLogs',
    timestamps: true,
    updatedAt: false, // Logs de auditoria são imutáveis
    indexes: [
      // Índices simples
      {
        fields: ['userId']
      },
      {
        fields: ['action']
      },
      {
        fields: ['resourceType']
      },
      {
        fields: ['companyId']
      },
      {
        fields: ['unitId']
      },
      {
        fields: ['createdAt']
      },
      {
        fields: ['success']
      },
      // Índices compostos para consultas otimizadas
      {
        name: 'audit_company_date_idx',
        fields: ['companyId', 'createdAt']
      },
      {
        name: 'audit_company_action_idx',
        fields: ['companyId', 'action']
      },
      {
        name: 'audit_company_resource_idx',
        fields: ['companyId', 'resourceType']
      },
      {
        name: 'audit_user_date_idx',
        fields: ['userId', 'createdAt']
      },
      {
        name: 'audit_company_success_idx',
        fields: ['companyId', 'success']
      },
      {
        name: 'audit_company_date_action_idx',
        fields: ['companyId', 'createdAt', 'action']
      },
      {
        name: 'audit_unit_date_idx',
        fields: ['unitId', 'createdAt']
      }
    ],
    // Logs de auditoria são imutáveis
    hooks: {
      beforeUpdate: () => {
        throw new Error('Logs de auditoria são imutáveis e não podem ser alterados');
      },
      beforeDestroy: () => {
        throw new Error('Logs de auditoria são imutáveis e não podem ser deletados');
      }
    }
  });

  return AuditLog;
};
