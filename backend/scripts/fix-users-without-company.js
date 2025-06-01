const { sequelize, User, Company } = require('../src/models');

const fixUsersWithoutCompany = async () => {
  try {
    // Connect to database
    await sequelize.authenticate();
    console.log('Database connected successfully');

    // Find all common users without companies
    const usersWithoutCompany = await User.findAll({
      where: { type: 'common' },
      include: [{ model: Company, required: false }]
    });

    const usersNeedingCompany = usersWithoutCompany.filter(user => !user.Company);

    console.log(`Found ${usersNeedingCompany.length} users without companies`);

    for (const user of usersNeedingCompany) {
      console.log(`Creating company for user: ${user.email}`);
      
      const companyName = `Empresa ${user.email.split('@')[0]}`;
      const cnpj = `${Math.floor(Math.random() * 90000000000000) + 10000000000000}`;
      
      await Company.create({
        name: companyName,
        cnpj: cnpj,
        status: 'ativo',
        UserId: user.id
      });
      
      console.log(`Created company "${companyName}" for ${user.email}`);
    }

    console.log('All users now have companies!');

  } catch (error) {
    console.error('Error fixing users without companies:', error);
  } finally {
    await sequelize.close();
  }
};

fixUsersWithoutCompany();
