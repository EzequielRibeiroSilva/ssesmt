const { AuditLog, User } = require('../models');
const { Op } = require('sequelize');
const cacheService = require('./cacheService');

class SecurityService {
  /**
   * Detectar múltiplas tentativas de login falhadas
   */
  static async detectFailedLogins(userEmail, ipAddress, timeWindowMinutes = 15) {
    try {
      const timeWindow = new Date(Date.now() - timeWindowMinutes * 60 * 1000);

      const failedAttempts = await AuditLog.count({
        where: {
          action: 'LOGIN',
          userEmail,
          success: false,
          createdAt: {
            [Op.gte]: timeWindow
          }
        }
      });

      // Detectar tentativas de IPs diferentes
      const ipAttempts = await AuditLog.count({
        where: {
          action: 'LOGIN',
          userEmail,
          ipAddress: {
            [Op.ne]: ipAddress
          },
          createdAt: {
            [Op.gte]: timeWindow
          }
        }
      });

      return {
        failedAttempts,
        ipAttempts,
        isSuspicious: failedAttempts >= 5 || ipAttempts >= 3,
        riskLevel: this.calculateRiskLevel(failedAttempts, ipAttempts)
      };
    } catch (error) {
      console.error('Erro ao detectar tentativas de login:', error);
      return { failedAttempts: 0, ipAttempts: 0, isSuspicious: false, riskLevel: 'LOW' };
    }
  }

  /**
   * Detectar acessos em horários atípicos
   */
  static async detectUnusualHours(userId, currentHour) {
    try {
      // Buscar padrão de horários dos últimos 30 dias
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const loginHours = await AuditLog.findAll({
        where: {
          userId,
          action: 'LOGIN',
          success: true,
          createdAt: {
            [Op.gte]: thirtyDaysAgo
          }
        },
        attributes: ['createdAt']
      });

      if (loginHours.length < 5) {
        return { isUnusual: false, confidence: 0 };
      }

      // Calcular distribuição de horários
      const hourCounts = new Array(24).fill(0);
      loginHours.forEach(log => {
        const hour = new Date(log.createdAt).getHours();
        hourCounts[hour]++;
      });

      // Verificar se o horário atual é atípico
      const currentHourCount = hourCounts[currentHour];
      const totalLogins = loginHours.length;
      const hourPercentage = (currentHourCount / totalLogins) * 100;

      return {
        isUnusual: hourPercentage < 5, // Menos de 5% dos logins neste horário
        confidence: Math.max(0, (5 - hourPercentage) / 5),
        hourPercentage,
        totalLogins
      };
    } catch (error) {
      console.error('Erro ao detectar horários atípicos:', error);
      return { isUnusual: false, confidence: 0 };
    }
  }

  /**
   * Detectar ações em massa suspeitas
   */
  static async detectMassActions(userId, action, timeWindowMinutes = 5) {
    try {
      const timeWindow = new Date(Date.now() - timeWindowMinutes * 60 * 1000);

      const actionCount = await AuditLog.count({
        where: {
          userId,
          action,
          createdAt: {
            [Op.gte]: timeWindow
          }
        }
      });

      // Definir limites por tipo de ação
      const limits = {
        'EMPLOYEE_DELETE': 3,
        'EQUIPMENT_DELETE': 5,
        'UNIT_DELETE': 2,
        'EPI_DELIVERY_CREATE': 20,
        'EMPLOYEE_CREATE': 10
      };

      const limit = limits[action] || 15;
      const isSuspicious = actionCount >= limit;

      return {
        actionCount,
        limit,
        isSuspicious,
        riskLevel: this.calculateMassActionRisk(actionCount, limit)
      };
    } catch (error) {
      console.error('Erro ao detectar ações em massa:', error);
      return { actionCount: 0, isSuspicious: false, riskLevel: 'LOW' };
    }
  }

  /**
   * Detectar acessos de localizações geográficas incomuns
   */
  static async detectUnusualLocation(userId, ipAddress) {
    try {
      // Buscar IPs dos últimos 30 dias
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const recentIPs = await AuditLog.findAll({
        where: {
          userId,
          action: 'LOGIN',
          success: true,
          ipAddress: {
            [Op.ne]: null
          },
          createdAt: {
            [Op.gte]: thirtyDaysAgo
          }
        },
        attributes: ['ipAddress'],
        group: ['ipAddress']
      });

      const knownIPs = recentIPs.map(log => log.ipAddress);
      const isNewIP = !knownIPs.includes(ipAddress);

      // Verificar se é IP privado/local
      const isPrivateIP = this.isPrivateIP(ipAddress);

      return {
        isNewIP,
        isPrivateIP,
        knownIPsCount: knownIPs.length,
        isSuspicious: isNewIP && !isPrivateIP && knownIPs.length > 0
      };
    } catch (error) {
      console.error('Erro ao detectar localização incomum:', error);
      return { isNewIP: false, isSuspicious: false };
    }
  }

  /**
   * Análise completa de segurança
   */
  static async performSecurityAnalysis(userId, userEmail, ipAddress, action) {
    try {
      const currentHour = new Date().getHours();

      const [
        failedLogins,
        unusualHours,
        massActions,
        unusualLocation
      ] = await Promise.all([
        this.detectFailedLogins(userEmail, ipAddress),
        this.detectUnusualHours(userId, currentHour),
        this.detectMassActions(userId, action),
        this.detectUnusualLocation(userId, ipAddress)
      ]);

      const overallRisk = this.calculateOverallRisk([
        failedLogins.riskLevel,
        unusualHours.isUnusual ? 'MEDIUM' : 'LOW',
        massActions.riskLevel,
        unusualLocation.isSuspicious ? 'HIGH' : 'LOW'
      ]);

      return {
        failedLogins,
        unusualHours,
        massActions,
        unusualLocation,
        overallRisk,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Erro na análise de segurança:', error);
      return { overallRisk: 'LOW', error: error.message };
    }
  }

  /**
   * Calcular nível de risco baseado em tentativas falhadas
   */
  static calculateRiskLevel(failedAttempts, ipAttempts) {
    if (failedAttempts >= 10 || ipAttempts >= 5) return 'HIGH';
    if (failedAttempts >= 5 || ipAttempts >= 3) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Calcular risco de ações em massa
   */
  static calculateMassActionRisk(count, limit) {
    const ratio = count / limit;
    if (ratio >= 2) return 'HIGH';
    if (ratio >= 1) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Calcular risco geral
   */
  static calculateOverallRisk(riskLevels) {
    const highCount = riskLevels.filter(r => r === 'HIGH').length;
    const mediumCount = riskLevels.filter(r => r === 'MEDIUM').length;

    if (highCount >= 2) return 'CRITICAL';
    if (highCount >= 1) return 'HIGH';
    if (mediumCount >= 2) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Verificar se é IP privado
   */
  static isPrivateIP(ip) {
    const privateRanges = [
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^192\.168\./,
      /^127\./,
      /^::1$/,
      /^localhost$/
    ];

    return privateRanges.some(range => range.test(ip));
  }
}

module.exports = SecurityService;
