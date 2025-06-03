const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Employee = sequelize.define('Employee', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    matricula: {
      type: DataTypes.STRING,
      allowNull: false
    },
    setor: {
      type: DataTypes.STRING,
      allowNull: false
    },
    funcao: {
      type: DataTypes.STRING,
      allowNull: false
    },
    admissao: {
      type: DataTypes.DATE,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('ativo', 'afastado', 'desligado'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    // NOVO CAMPO PARA SISTEMA MULTI-UNIDADES
    UnitId: {
      type: DataTypes.UUID,
      allowNull: true, // Opcional para manter compatibilidade durante migração
      comment: 'ID da unidade à qual o colaborador pertence'
    }
  }, {
    timestamps: true
  });

  return Employee;
};