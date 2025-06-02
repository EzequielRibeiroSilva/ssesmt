const { User } = require('../src/models');
const bcrypt = require('bcrypt');

const testLogin = async () => {
  try {
    console.log('Testing login functionality...');

    // Find admin user
    const user = await User.findOne({ 
      where: { email: 'admin@ssesmt.com' }
    });

    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log('✅ User found:', user.email);
    console.log('📧 Email:', user.email);
    console.log('🔑 Password hash:', user.password);
    console.log('📊 Status:', user.status);
    console.log('👤 Type:', user.type);

    // Test password comparison
    const testPassword = '123456';
    console.log('\n🔍 Testing password:', testPassword);

    // Direct bcrypt comparison
    const directCompare = await bcrypt.compare(testPassword, user.password);
    console.log('🔐 Direct bcrypt.compare result:', directCompare);

    // Using model method
    if (user.comparePassword) {
      const modelCompare = await user.comparePassword(testPassword);
      console.log('🏷️ Model comparePassword result:', modelCompare);
    } else {
      console.log('❌ comparePassword method not found');
    }

    // Test with wrong password
    const wrongPassword = 'wrongpassword';
    const wrongCompare = await bcrypt.compare(wrongPassword, user.password);
    console.log('❌ Wrong password test:', wrongCompare);

  } catch (error) {
    console.error('❌ Error testing login:', error);
  }
};

// Execute if run directly
if (require.main === module) {
  testLogin()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { testLogin };
