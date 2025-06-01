const bcrypt = require('bcrypt');

const testPassword = async () => {
  const password = 'admin123';
  const hash = '$2b$10$avZ2NYmqZEjxNjTonWeLOu9SyKDNW202TbCo7MmzwcK6o./3C1ES2';
  
  console.log('Testing password:', password);
  console.log('Against hash:', hash);
  
  try {
    const isValid = await bcrypt.compare(password, hash);
    console.log('Password is valid:', isValid);
    
    // Also test creating a new hash
    const newHash = await bcrypt.hash(password, 10);
    console.log('New hash:', newHash);
    
    const isNewValid = await bcrypt.compare(password, newHash);
    console.log('New hash is valid:', isNewValid);
  } catch (error) {
    console.error('Error testing password:', error);
  }
};

testPassword();
