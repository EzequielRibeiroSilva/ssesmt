const { sequelize, User, Company } = require('../src/models');

const testUserCompany = async () => {
  try {
    // Connect to database
    await sequelize.authenticate();
    console.log('Database connected successfully');

    // Find user with company
    const user = await User.findOne({
      where: { email: 'usuario@empresa.com' },
      include: [{ model: Company }]
    });

    if (user) {
      console.log('User found:', {
        id: user.id,
        email: user.email,
        type: user.type
      });
      
      if (user.Company) {
        console.log('Company found:', {
          id: user.Company.id,
          name: user.Company.name,
          cnpj: user.Company.cnpj,
          UserId: user.Company.UserId
        });
      } else {
        console.log('No company associated with user');
        
        // Let's check if there's a company with this user's ID
        const company = await Company.findOne({
          where: { UserId: user.id }
        });
        
        if (company) {
          console.log('Found company by UserId:', {
            id: company.id,
            name: company.name,
            cnpj: company.cnpj,
            UserId: company.UserId
          });
        } else {
          console.log('No company found with this UserId');
        }
      }
    } else {
      console.log('User not found');
    }

  } catch (error) {
    console.error('Error testing user-company association:', error);
  } finally {
    await sequelize.close();
  }
};

testUserCompany();
