const { DataTypes } = require('sequelize');
const bcrypt = require('bcrypt');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    type: {
      type: DataTypes.ENUM('master', 'common', 'auxiliar'),
      allowNull: false,
      defaultValue: 'common'
    },
    status: {
      type: DataTypes.ENUM('ativo', 'inativo'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    // NOVOS CAMPOS PARA SISTEMA MULTI-UNIDADES
    accountType: {
      type: DataTypes.ENUM('simple', 'multi'),
      allowNull: false,
      defaultValue: 'simple',
      comment: 'Tipo de conta: simple (1 unidade) ou multi (múltiplas unidades)'
    },
    unitLimit: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      comment: 'Limite máximo de unidades que o usuário pode criar'
    },
    // CAMPOS PARA SISTEMA DE AUXILIARES
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Users',
        key: 'id'
      },
      comment: 'ID do usuário que criou este auxiliar (apenas para auxiliares)'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Status ativo/inativo do usuário (especialmente para auxiliares)'
    },
    // CAMPOS DE PERFIL DO USUÁRIO
    name: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Nome completo do usuário'
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Telefone de contato do usuário'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço completo do usuário'
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'URL ou caminho da foto de perfil do usuário'
    }
  }, {
    timestamps: true,
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          user.password = await bcrypt.hash(user.password, 10);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('password')) {
          user.password = await bcrypt.hash(user.password, 10);
        }
      }
    }
  });

  User.prototype.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  };

  return User;
};