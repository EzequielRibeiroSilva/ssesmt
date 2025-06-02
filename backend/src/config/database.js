const { sequelize, User, Company } = require('../models');
const bcrypt = require('bcrypt');

// Initialize database SAFELY (preserves existing data)
const initializeDatabase = async () => {
  try {
    // Sync all models with database WITHOUT destroying existing data
    await sequelize.sync({ alter: true });
    console.log('Database synchronized successfully (existing data preserved)');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({
      where: { email: 'admin@ssesmt.com' }
    });

    if (!existingAdmin) {
      console.log('Creating initial admin user...');

      // Create admin user only if it doesn't exist
      const adminUser = await User.create({
        email: 'admin@ssesmt.com',
        password: '123456', // Will be hashed by model hook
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

      console.log('Initial admin user created successfully');
    } else {
      console.log('Admin user already exists, skipping creation');
    }

    console.log('Database initialization completed safely');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
};

// DANGEROUS: Only use for complete reset (development only)
const resetDatabase = async () => {
  try {
    console.log('⚠️  WARNING: This will DELETE ALL DATA!');
    await sequelize.sync({ force: true });
    console.log('Database reset completed');
  } catch (error) {
    console.error('Error resetting database:', error);
  }
};

module.exports = { initializeDatabase, resetDatabase };