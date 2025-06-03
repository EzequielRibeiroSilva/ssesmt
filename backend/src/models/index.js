const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
  }
);

// Import models
const User = require('./user.model')(sequelize);
const Company = require('./company.model')(sequelize);
const Employee = require('./employee.model')(sequelize);
const Equipment = require('./equipment.model')(sequelize);
const EquipmentDelivery = require('./equipmentDelivery.model')(sequelize);
const Alert = require('./alert.model')(sequelize);
const EmployeeHistory = require('./employeeHistory.model')(sequelize);
const EnhancedSignature = require('./enhancedSignature')(sequelize, require('sequelize').DataTypes);

// Define associations
User.hasOne(Company);
Company.belongsTo(User);

Company.hasMany(Employee);
Employee.belongsTo(Company);

Employee.hasMany(EquipmentDelivery);
EquipmentDelivery.belongsTo(Employee);

Equipment.hasMany(EquipmentDelivery);
EquipmentDelivery.belongsTo(Equipment);

Employee.hasMany(Alert);
Alert.belongsTo(Employee);

EquipmentDelivery.hasMany(Alert);
Alert.belongsTo(EquipmentDelivery);

Employee.hasMany(EmployeeHistory, { foreignKey: 'employeeId' });
EmployeeHistory.belongsTo(Employee, { foreignKey: 'employeeId' });

User.hasMany(EmployeeHistory, { foreignKey: 'updatedBy' });
EmployeeHistory.belongsTo(User, { foreignKey: 'updatedBy' });

// Enhanced Signature associations
EquipmentDelivery.hasMany(EnhancedSignature, { foreignKey: 'documentId', as: 'enhancedSignatures' });
EnhancedSignature.belongsTo(EquipmentDelivery, { foreignKey: 'documentId', as: 'document' });

User.hasMany(EnhancedSignature, { foreignKey: 'userId', as: 'enhancedSignatures' });
EnhancedSignature.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Employee.hasMany(EnhancedSignature, { foreignKey: 'employeeId', as: 'enhancedSignatures' });
EnhancedSignature.belongsTo(Employee, { foreignKey: 'employeeId', as: 'employee' });

// Export models and sequelize instance
module.exports = {
  sequelize,
  Sequelize,
  User,
  Company,
  Employee,
  Equipment,
  EquipmentDelivery,
  Alert,
  EmployeeHistory,
  EnhancedSignature
};