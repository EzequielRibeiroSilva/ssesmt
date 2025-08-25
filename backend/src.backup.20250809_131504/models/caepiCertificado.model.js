const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const CaepiCertificado = sequelize.define('CaepiCertificado', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false
    },
    numero_ca: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      comment: 'Número do Certificado de Aprovação'
    },
    descricao: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Descrição do equipamento'
    },
    fabricante: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: 'Nome do fabricante'
    },
    validade: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data de validade do certificado'
    },
    situacao: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: 'Situação do certificado (ativo, vencido, cancelado, etc.)'
    },
    norma: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: 'Norma técnica aplicável'
    },
    data_atualizacao: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'Data da última atualização dos dados'
    }
  }, {
    tableName: 'caepi_certificados',
    timestamps: true,
    indexes: [
      {
        fields: ['numero_ca'],
        name: 'idx_caepi_numero_ca'
      },
      {
        fields: ['situacao'],
        name: 'idx_caepi_situacao'
      },
      {
        fields: ['validade'],
        name: 'idx_caepi_validade'
      },
      {
        fields: ['data_atualizacao'],
        name: 'idx_caepi_data_atualizacao'
      }
    ]
  });

  // Métodos estáticos úteis
  CaepiCertificado.findByCA = function(numeroCA) {
    return this.findOne({
      where: { numero_ca: numeroCA }
    });
  };

  CaepiCertificado.findValidCertificates = function() {
    return this.findAll({
      where: {
        situacao: 'VÁLIDO',
        validade: {
          [sequelize.Sequelize.Op.gte]: new Date()
        }
      }
    });
  };

  CaepiCertificado.findExpiredCertificates = function() {
    return this.findAll({
      where: {
        validade: {
          [sequelize.Sequelize.Op.lt]: new Date()
        }
      }
    });
  };

  return CaepiCertificado;
};
