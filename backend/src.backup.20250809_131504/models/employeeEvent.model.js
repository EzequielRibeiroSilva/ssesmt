const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const EmployeeEvent = sequelize.define('EmployeeEvent', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    employeeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Employees',
        key: 'id'
      }
    },
    eventType: {
      type: DataTypes.ENUM('function_change', 'sector_change', 'status_change', 'unit_transfer'),
      allowNull: false
    },
    previousValue: {
      type: DataTypes.STRING,
      allowNull: false
    },
    newValue: {
      type: DataTypes.STRING,
      allowNull: false
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    eventDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      }
    }
  }, {
    tableName: 'EmployeeEvents',
    timestamps: true,
    // Garantir imutabilidade - não permitir updates
    hooks: {
      beforeUpdate: () => {
        throw new Error('EmployeeEvents são imutáveis e não podem ser alterados');
      },
      beforeDestroy: () => {
        throw new Error('EmployeeEvents são imutáveis e não podem ser deletados');
      }
    }
  });

  return EmployeeEvent;
};
