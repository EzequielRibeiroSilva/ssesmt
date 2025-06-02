const { User, Company, Employee, Equipment, EquipmentDelivery, Alert } = require('../src/models');
const fs = require('fs');
const path = require('path');

const backupData = async () => {
  try {
    console.log('📦 Starting data backup...');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(__dirname, '..', 'backups');
    
    // Create backups directory if it doesn't exist
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const backupFile = path.join(backupDir, `backup-${timestamp}.json`);

    // Fetch all data
    const [users, companies, employees, equipment, deliveries, alerts] = await Promise.all([
      User.findAll({ include: [Company] }),
      Company.findAll(),
      Employee.findAll(),
      Equipment.findAll(),
      EquipmentDelivery.findAll({ include: [Employee, Equipment] }),
      Alert.findAll({ include: [Employee, EquipmentDelivery] })
    ]);

    const backupData = {
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      data: {
        users: users.map(u => u.toJSON()),
        companies: companies.map(c => c.toJSON()),
        employees: employees.map(e => e.toJSON()),
        equipment: equipment.map(eq => eq.toJSON()),
        deliveries: deliveries.map(d => d.toJSON()),
        alerts: alerts.map(a => a.toJSON())
      },
      counts: {
        users: users.length,
        companies: companies.length,
        employees: employees.length,
        equipment: equipment.length,
        deliveries: deliveries.length,
        alerts: alerts.length
      }
    };

    // Write backup file
    fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2));

    console.log('✅ Backup completed successfully!');
    console.log(`📁 Backup file: ${backupFile}`);
    console.log('📊 Data backed up:');
    console.log(`   👥 Users: ${backupData.counts.users}`);
    console.log(`   🏢 Companies: ${backupData.counts.companies}`);
    console.log(`   👤 Employees: ${backupData.counts.employees}`);
    console.log(`   🛡️ Equipment: ${backupData.counts.equipment}`);
    console.log(`   📋 Deliveries: ${backupData.counts.deliveries}`);
    console.log(`   🚨 Alerts: ${backupData.counts.alerts}`);

    return backupFile;
  } catch (error) {
    console.error('❌ Error creating backup:', error);
    throw error;
  }
};

// Execute if run directly
if (require.main === module) {
  backupData()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { backupData };
