'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Risks', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      nome: {
        type: Sequelize.STRING,
        allowNull: false
      },
      tipo: {
        type: Sequelize.ENUM('fisico', 'quimico', 'biologico', 'ergonomico', 'psicossocial', 'acidente'),
        allowNull: false
      },
      descricao: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      ativo: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    // Inserir riscos padrão
    await queryInterface.bulkInsert('Risks', [
      // Riscos Físicos
      { nome: 'Ruído', tipo: 'fisico', descricao: 'Exposição a ruído acima dos limites de tolerância', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Vibração', tipo: 'fisico', descricao: 'Exposição a vibrações localizadas ou de corpo inteiro', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Calor', tipo: 'fisico', descricao: 'Exposição a temperaturas elevadas', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Frio', tipo: 'fisico', descricao: 'Exposição a baixas temperaturas', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Radiação Ionizante', tipo: 'fisico', descricao: 'Exposição a radiações ionizantes', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Radiação Não Ionizante', tipo: 'fisico', descricao: 'Exposição a radiações não ionizantes', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Pressão Anormal', tipo: 'fisico', descricao: 'Trabalho sob pressão atmosférica anormal', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      
      // Riscos Químicos
      { nome: 'Poeiras Minerais', tipo: 'quimico', descricao: 'Exposição a poeiras de origem mineral', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Poeiras Vegetais', tipo: 'quimico', descricao: 'Exposição a poeiras de origem vegetal', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Fumos Metálicos', tipo: 'quimico', descricao: 'Exposição a fumos de soldagem e processos metalúrgicos', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Gases', tipo: 'quimico', descricao: 'Exposição a gases tóxicos ou asfixiantes', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Vapores', tipo: 'quimico', descricao: 'Exposição a vapores de solventes e produtos químicos', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Névoas', tipo: 'quimico', descricao: 'Exposição a névoas de óleos e produtos químicos', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Neblinas', tipo: 'quimico', descricao: 'Exposição a neblinas de produtos químicos', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      
      // Riscos Biológicos
      { nome: 'Vírus', tipo: 'biologico', descricao: 'Exposição a agentes virais', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Bactérias', tipo: 'biologico', descricao: 'Exposição a agentes bacterianos', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Fungos', tipo: 'biologico', descricao: 'Exposição a fungos e leveduras', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Parasitas', tipo: 'biologico', descricao: 'Exposição a parasitas', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      
      // Riscos Ergonômicos
      { nome: 'Levantamento de Peso', tipo: 'ergonomico', descricao: 'Levantamento e transporte manual de cargas', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Postura Inadequada', tipo: 'ergonomico', descricao: 'Trabalho em posturas inadequadas', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Movimentos Repetitivos', tipo: 'ergonomico', descricao: 'Execução de movimentos repetitivos', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Trabalho em Pé', tipo: 'ergonomico', descricao: 'Trabalho prolongado em pé', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Trabalho Sentado', tipo: 'ergonomico', descricao: 'Trabalho prolongado sentado', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      
      // Riscos Psicossociais
      { nome: 'Estresse', tipo: 'psicossocial', descricao: 'Exposição a fatores estressantes', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Trabalho Noturno', tipo: 'psicossocial', descricao: 'Trabalho em turnos noturnos', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Responsabilidade', tipo: 'psicossocial', descricao: 'Excesso de responsabilidade', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Monotonia', tipo: 'psicossocial', descricao: 'Trabalho monótono e repetitivo', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      
      // Riscos de Acidentes
      { nome: 'Máquinas e Equipamentos', tipo: 'acidente', descricao: 'Risco de acidentes com máquinas', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Ferramentas Defeituosas', tipo: 'acidente', descricao: 'Uso de ferramentas inadequadas', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Eletricidade', tipo: 'acidente', descricao: 'Risco de choque elétrico', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Incêndio', tipo: 'acidente', descricao: 'Risco de incêndio e explosão', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Trabalho em Altura', tipo: 'acidente', descricao: 'Trabalho em altura superior a 2 metros', ativo: true, createdAt: new Date(), updatedAt: new Date() },
      { nome: 'Espaço Confinado', tipo: 'acidente', descricao: 'Trabalho em espaços confinados', ativo: true, createdAt: new Date(), updatedAt: new Date() }
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Risks');
  }
};
