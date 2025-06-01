const { sequelize } = require('../src/models');
const bcrypt = require('bcrypt');

const fixAdminPasswordDirect = async () => {
  try {
    // Connect to database
    await sequelize.authenticate();
    console.log('Database connected successfully');

    // Hash the correct password
    const correctPassword = 'admin123';
    const hashedPassword = await bcrypt.hash(correctPassword, 10);
    
    console.log('New hashed password:', hashedPassword);

    // Update directly in database to avoid hooks
    const [results] = await sequelize.query(
      'UPDATE "Users" SET password = :password WHERE email = :email',
      {
        replacements: {
          password: hashedPassword,
          email: 'admin@ssesmt.com'
        }
      }
    );

    console.log('Admin password updated directly in database!');

    // Test the new password
    const isValid = await bcrypt.compare(correctPassword, hashedPassword);
    console.log('Password validation test:', isValid);

    // Verify in database
    const [user] = await sequelize.query(
      'SELECT email, password FROM "Users" WHERE email = :email',
      {
        replacements: { email: 'admin@ssesmt.com' }
      }
    );

    if (user.length > 0) {
      console.log('Password in database:', user[0].password);
      const dbPasswordValid = await bcrypt.compare(correctPassword, user[0].password);
      console.log('Database password validation:', dbPasswordValid);
    }

  } catch (error) {
    console.error('Error fixing admin password:', error);
  } finally {
    await sequelize.close();
  }
};

fixAdminPasswordDirect();
