const { sequelize, User, Company } = require('../models');
const bcrypt = require('bcrypt');

// Initialize database
const initializeDatabase = async () => {
  try {
    // Sync all models with database
    await sequelize.sync({ force: true });
    console.log('Database synchronized successfully');

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 10);
    const adminUser = await User.create({
      email: 'admin@ssesmt.com',
      password: adminPassword,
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

    console.log('Initial data created successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
};

module.exports = { initializeDatabase };