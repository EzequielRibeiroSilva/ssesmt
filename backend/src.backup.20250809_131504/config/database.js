const { sequelize, User, Company } = require('../models');
const bcrypt = require('bcrypt');
const logger = require('../utils/logger');

// Initialize database SAFELY (preserves existing data)
const initializeDatabase = async () => {
  try {
    // Sync all models with database WITHOUT destroying existing data
    await sequelize.sync({ alter: true });
    logger.info('Database synchronized successfully (existing data preserved)');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({
      where: { email: 'admin@ssesmt.com' }
    });

    if (!existingAdmin) {
      logger.info('Creating initial admin user...');

      // Create admin user only if it doesn't exist
      const adminUser = await User.create({
        email: process.env.ADMIN_EMAIL || 'admin@ssesmt.com',
        password: process.env.ADMIN_PASSWORD || '123456', // Will be hashed by model hook
        type: 'master',
        status: 'ativo'
      });

      // Create admin company
      await Company.create({
        name: 'SSESMT Admin',
        cnpj: '00000000000000',
        status: 'ativo',
        UserId: adminUser.id
      });

      logger.info('Initial admin user created successfully');
    } else {
      logger.info('Admin user already exists, skipping creation');
    }

    logger.info('Database initialization completed safely');
  } catch (error) {
    logger.error('Error initializing database', error);
  }
};

// DANGEROUS: Only use for complete reset (development only)
const resetDatabase = async () => {
  try {
    logger.warn('⚠️  WARNING: This will DELETE ALL DATA!');
    await sequelize.sync({ force: true });
    logger.info('Database reset completed');
  } catch (error) {
    logger.error('Error resetting database', error);
  }
};

module.exports = { initializeDatabase, resetDatabase };