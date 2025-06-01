const { sequelize } = require('../src/models');
const bcrypt = require('bcrypt');

const fixBehringerPassword = async () => {
  try {
    // Connect to database
    await sequelize.authenticate();
    console.log('Database connected successfully');

    // Hash the password
    const password = '123456';
    const hashedPassword = await bcrypt.hash(password, 10);
    
    console.log('Updating behringer password...');

    // Update directly in database to avoid hooks
    const [results] = await sequelize.query(
      'UPDATE "Users" SET password = :password WHERE email = :email',
      {
        replacements: {
          password: hashedPassword,
          email: 'behringer@example.com'
        }
      }
    );

    console.log('Behringer password updated successfully!');

    // Test the new password
    const isValid = await bcrypt.compare(password, hashedPassword);
    console.log('Password validation test:', isValid);

  } catch (error) {
    console.error('Error fixing behringer password:', error);
  } finally {
    await sequelize.close();
  }
};

fixBehringerPassword();
