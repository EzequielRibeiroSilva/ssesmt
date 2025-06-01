const { sequelize, User } = require('../src/models');
const bcrypt = require('bcrypt');

const fixAdminPassword = async () => {
  try {
    // Connect to database
    await sequelize.authenticate();
    console.log('Database connected successfully');

    // Find admin user
    const adminUser = await User.findOne({
      where: { email: 'admin@ssesmt.com' }
    });

    if (!adminUser) {
      console.log('Admin user not found');
      return;
    }

    console.log('Found admin user:', adminUser.email);

    // Hash the correct password
    const correctPassword = 'admin123';
    const hashedPassword = await bcrypt.hash(correctPassword, 10);
    
    console.log('New hashed password:', hashedPassword);

    // Update the user's password
    await adminUser.update({ password: hashedPassword });
    
    console.log('Admin password updated successfully!');

    // Test the new password
    const isValid = await bcrypt.compare(correctPassword, hashedPassword);
    console.log('Password validation test:', isValid);

  } catch (error) {
    console.error('Error fixing admin password:', error);
  } finally {
    await sequelize.close();
  }
};

fixAdminPassword();
