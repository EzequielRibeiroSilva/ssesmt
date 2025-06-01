const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const EmployeeHistory = sequelize.define('EmployeeHistory', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    employeeId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    changes: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    updatedBy: {
      type: DataTypes.UUID,
      allowNull: false
    }
  }, {
    timestamps: true,
    updatedAt: false
  });

  return EmployeeHistory;
};