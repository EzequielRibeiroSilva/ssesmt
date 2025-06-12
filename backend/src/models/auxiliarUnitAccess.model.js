const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const AuxiliarUnitAccess = sequelize.define('AuxiliarUnitAccess', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    auxiliarId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      },
      comment: 'ID do usuário auxiliar'
    },
    unitId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Units',
        key: 'id'
      },
      comment: 'ID da unidade à qual o auxiliar tem acesso'
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      },
      comment: 'ID do usuário comum que concedeu este acesso'
    }
  }, {
    timestamps: true,
    tableName: 'AuxiliarUnitAccess',
    indexes: [
      {
        fields: ['auxiliarId'],
        name: 'idx_auxiliar_unit_access_auxiliar_id'
      },
      {
        fields: ['unitId'],
        name: 'idx_auxiliar_unit_access_unit_id'
      },
      {
        fields: ['createdBy'],
        name: 'idx_auxiliar_unit_access_created_by'
      },
      {
        fields: ['auxiliarId', 'unitId'],
        unique: true,
        name: 'idx_auxiliar_unit_access_auxiliar_unit'
      }
    ]
  });

  return AuxiliarUnitAccess;
};
