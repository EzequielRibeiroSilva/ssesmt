const { sequelize, User, Company } = require('../src/models');

const associateUserToCompany = async () => {
  try {
    // Connect to database
    await sequelize.authenticate();
    console.log('Database connected successfully');

    // Find the common user
    const commonUser = await User.findOne({
      where: { email: 'usuario@empresa.com' }
    });

    if (!commonUser) {
      console.log('Common user not found');
      return;
    }

    console.log('Found common user:', commonUser.email);

    // Find the admin company
    const adminCompany = await Company.findOne({
      where: { name: 'SSESMT Admin' }
    });

    if (!adminCompany) {
      console.log('Admin company not found');
      return;
    }

    console.log('Found admin company:', adminCompany.name);

    // Create a new company for the common user
    const newCompany = await Company.create({
      name: 'Empresa Teste',
      cnpj: '12345678000199',
      status: 'ativo',
      UserId: commonUser.id
    });

    console.log('Created new company for common user:', newCompany.name);
    console.log('Company ID:', newCompany.id);

  } catch (error) {
    console.error('Error associating user to company:', error);
  } finally {
    await sequelize.close();
  }
};

associateUserToCompany();
