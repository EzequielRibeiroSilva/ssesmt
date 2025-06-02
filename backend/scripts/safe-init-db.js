const { initializeDatabase } = require('../src/config/database');

console.log('🛡️  Starting SAFE database initialization...');
console.log('📋 This script will:');
console.log('   ✅ Create tables if they don\'t exist');
console.log('   ✅ Update table structure if needed');
console.log('   ✅ PRESERVE all existing data');
console.log('   ✅ Create admin user only if it doesn\'t exist');
console.log('');

// Run SAFE database initialization
initializeDatabase()
  .then(() => {
    console.log('');
    console.log('🎉 Safe database initialization completed successfully!');
    console.log('📊 All your data has been preserved.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Safe database initialization failed:', error);
    process.exit(1);
  });
