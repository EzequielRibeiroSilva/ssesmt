const { sequelize, User, Company } = require('../src/models');
const bcrypt = require('bcrypt');

const createTestUser = async () => {
  try {
    // Connect to database
    await sequelize.authenticate();
    console.log('Database connected successfully');

    // Find the admin company to associate with the test user
    const adminCompany = await Company.findOne({
      where: { name: 'SSESMT Admin' }
    });

    if (!adminCompany) {
      console.log('Admin company not found. Creating one...');
      return;
    }

    console.log('Found admin company:', adminCompany.name);

    // Check if test user already exists
    const existingUser = await User.findOne({
      where: { email: 'usuario@empresa.com' }
    });

    if (existingUser) {
      console.log('Test user already exists');
      return;
    }

    // Hash the password directly to avoid hooks
    const password = '123456';
    const hashedPassword = await bcrypt.hash(password, 10);
    
    console.log('Creating test user with hashed password...');

    // Create user directly in database to avoid hooks
    await sequelize.query(
      `INSERT INTO "Users" (id, email, password, type, status, "createdAt", "updatedAt") 
       VALUES (gen_random_uuid(), :email, :password, :type, :status, NOW(), NOW())`,
      {
        replacements: {
          email: 'usuario@empresa.com',
          password: hashedPassword,
          type: 'common',
          status: 'ativo'
        }
      }
    );

    console.log('Test user created successfully!');

    // Test the password
    const isValid = await bcrypt.compare(password, hashedPassword);
    console.log('Password validation test:', isValid);

    // Verify user was created
    const [users] = await sequelize.query(
      'SELECT id, email, type, status FROM "Users" WHERE email = :email',
      {
        replacements: { email: 'usuario@empresa.com' }
      }
    );

    if (users.length > 0) {
      console.log('Created user:', users[0]);
    }

  } catch (error) {
    console.error('Error creating test user:', error);
  } finally {
    await sequelize.close();
  }
};

createTestUser();
