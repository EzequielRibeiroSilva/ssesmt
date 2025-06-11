const { UserSettings, User } = require('../models');
const AuditService = require('../services/auditService');

/**
 * Obter configurações do usuário
 */
exports.getUserSettings = async (req, res, next) => {
  try {
    const userId = req.user.id;

    let settings = await UserSettings.findOne({
      where: { userId }
    });

    // Se não existir, criar com valores padrão
    if (!settings) {
      settings = await UserSettings.create({
        userId,
        analyticsSettings: {
          autoRefresh: false,
          realTime: false,
          notifications: true,
          exportFormat: 'pdf',
          reportFrequency: 'monthly',
          autoReports: false,
          cacheDuration: '5',
          dataRetention: '90'
        },
        dashboardSettings: {
          defaultPeriod: '30',
          autoRefreshInterval: 300000,
          showInsights: true,
          compactView: false,
          theme: 'light'
        },
        notificationSettings: {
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
        uiSettings: {
          sidebarCollapsed: false,
          tablePageSize: 10,
          dateFormat: 'DD/MM/YYYY',
          timeFormat: '24h',
          language: 'pt-BR'
        },
        privacySettings: {
          shareAnalytics: false,
          allowTracking: false,
          dataRetentionDays: 90
        }
      });
    }

    return res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('Erro ao buscar configurações do usuário:', error);
    next(error);
  }
};

/**
 * Atualizar configurações do usuário
 */
exports.updateUserSettings = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { 
      analyticsSettings, 
      dashboardSettings, 
      notificationSettings, 
      uiSettings, 
      privacySettings 
    } = req.body;

    let settings = await UserSettings.findOne({
      where: { userId }
    });

    const updateData = {};
    
    // Atualizar apenas os campos fornecidos
    if (analyticsSettings) {
      updateData.analyticsSettings = analyticsSettings;
    }
    if (dashboardSettings) {
      updateData.dashboardSettings = dashboardSettings;
    }
    if (notificationSettings) {
      updateData.notificationSettings = notificationSettings;
    }
    if (uiSettings) {
      updateData.uiSettings = uiSettings;
    }
    if (privacySettings) {
      updateData.privacySettings = privacySettings;
    }

    if (!settings) {
      // Criar se não existir
      settings = await UserSettings.create({
        userId,
        ...updateData
      });
    } else {
      // Atualizar existente
      await settings.update(updateData);
    }

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'UPDATE_USER_SETTINGS',
      resourceType: 'USER_SETTINGS',
      resourceId: settings.id,
      resourceName: `Configurações do usuário ${req.user.email}`,
      description: 'Configurações de usuário atualizadas',
      newValues: updateData,
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Configurações atualizadas com sucesso',
      data: settings
    });
  } catch (error) {
    console.error('Erro ao atualizar configurações do usuário:', error);
    next(error);
  }
};

/**
 * Atualizar configurações específicas de analytics
 */
exports.updateAnalyticsSettings = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const analyticsSettings = req.body;

    let settings = await UserSettings.findOne({
      where: { userId }
    });

    if (!settings) {
      settings = await UserSettings.create({
        userId,
        analyticsSettings
      });
    } else {
      await settings.update({
        analyticsSettings: {
          ...settings.analyticsSettings,
          ...analyticsSettings
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Configurações de analytics atualizadas',
      data: settings.analyticsSettings
    });
  } catch (error) {
    console.error('Erro ao atualizar configurações de analytics:', error);
    next(error);
  }
};

/**
 * Resetar configurações para padrão
 */
exports.resetUserSettings = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const defaultSettings = {
      analyticsSettings: {
        autoRefresh: false,
        realTime: false,
        notifications: true,
        exportFormat: 'pdf',
        reportFrequency: 'monthly',
        autoReports: false,
        cacheDuration: '5',
        dataRetention: '90'
      },
      dashboardSettings: {
        defaultPeriod: '30',
        autoRefreshInterval: 300000,
        showInsights: true,
        compactView: false,
        theme: 'light'
      },
      notificationSettings: {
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
      uiSettings: {
        sidebarCollapsed: false,
        tablePageSize: 10,
        dateFormat: 'DD/MM/YYYY',
        timeFormat: '24h',
        language: 'pt-BR'
      },
      privacySettings: {
        shareAnalytics: false,
        allowTracking: false,
        dataRetentionDays: 90
      }
    };

    let settings = await UserSettings.findOne({
      where: { userId }
    });

    if (!settings) {
      settings = await UserSettings.create({
        userId,
        ...defaultSettings
      });
    } else {
      await settings.update(defaultSettings);
    }

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'RESET_USER_SETTINGS',
      resourceType: 'USER_SETTINGS',
      resourceId: settings.id,
      resourceName: `Configurações do usuário ${req.user.email}`,
      description: 'Configurações resetadas para padrão',
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Configurações resetadas para padrão',
      data: settings
    });
  } catch (error) {
    console.error('Erro ao resetar configurações:', error);
    next(error);
  }
};

/**
 * Exportar configurações do usuário
 */
exports.exportUserSettings = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const settings = await UserSettings.findOne({
      where: { userId }
    });

    if (!settings) {
      return res.status(404).json({
        success: false,
        message: 'Configurações não encontradas'
      });
    }

    const exportData = {
      exportedAt: new Date().toISOString(),
      userId: userId,
      settings: {
        analyticsSettings: settings.analyticsSettings,
        dashboardSettings: settings.dashboardSettings,
        notificationSettings: settings.notificationSettings,
        uiSettings: settings.uiSettings,
        privacySettings: settings.privacySettings
      }
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=configuracoes_usuario.json');

    return res.status(200).json(exportData);
  } catch (error) {
    console.error('Erro ao exportar configurações:', error);
    next(error);
  }
};
