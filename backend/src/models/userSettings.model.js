const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const UserSettings = sequelize.define('UserSettings', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      comment: 'ID do usuário proprietário das configurações'
    },
    // Configurações de Analytics
    analyticsSettings: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: {
        autoRefresh: false,
        realTime: false,
        notifications: true,
        exportFormat: 'pdf',
        reportFrequency: 'monthly',
        autoReports: false,
        cacheDuration: '5',
        dataRetention: '90'
      },
      comment: 'Configurações de analytics e relatórios'
    },
    // Configurações de Dashboard
    dashboardSettings: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: {
        defaultPeriod: '30',
        autoRefreshInterval: 300000, // 5 minutos
        showInsights: true,
        compactView: false,
        theme: 'light'
      },
      comment: 'Configurações de dashboard'
    },
    // Configurações de Notificações
    notificationSettings: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: {
        emailNotifications: true,
        browserNotifications: false,
        alertsEnabled: true,
        reminderFrequency: 'daily',
        quietHours: {
          enabled: false,
          start: '22:00',
          end: '08:00'
        }
      },
      comment: 'Configurações de notificações'
    },
    // Configurações de Interface
    uiSettings: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: {
        sidebarCollapsed: false,
        tablePageSize: 10,
        dateFormat: 'DD/MM/YYYY',
        timeFormat: '24h',
        language: 'pt-BR'
      },
      comment: 'Configurações de interface do usuário'
    },
    // Configurações de Privacidade
    privacySettings: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: {
        shareAnalytics: false,
        allowTracking: false,
        dataRetentionDays: 90
      },
      comment: 'Configurações de privacidade'
    },
    // Última atualização
    lastUpdated: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    timestamps: true,
    tableName: 'UserSettings',
    indexes: [
      {
        unique: true,
        fields: ['userId']
      }
    ],
    hooks: {
      beforeUpdate: (settings) => {
        settings.lastUpdated = new Date();
      }
    }
  });

  return UserSettings;
};
