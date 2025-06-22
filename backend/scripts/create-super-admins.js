const { User, Company } = require('../src/models');
const bcrypt = require('bcrypt');

const createSuperAdmins = async () => {
  try {
    console.log('🚀 Criando usuários Super Admin...');

    // Lista dos Super Admins
    const superAdmins = [
      {
        email: 'eumandoadmin@ssesmt.com',
        password: 'Qw{3}c4nQuiel8bB',
        name: 'Super Admin Principal'
      },
      {
        email: 'admincentral@ssesmt.com', 
        password: 'ribeiroeyW@*50gwf3"',
        name: 'Admin Central'
      },
      {
        email: 'gestao.admin@ssesmt.com',
        password: 'cqUsYsilva10)3-6\\',
        name: 'Gestão Admin'
      }
    ];

    for (const admin of superAdmins) {
      // Verificar se já existe
      const existingUser = await User.findOne({
        where: { email: admin.email }
      });

      if (existingUser) {
        console.log(`⚠️ Usuário ${admin.email} já existe, pulando...`);
        continue;
      }

      // Criar usuário Super Admin
      const superAdminUser = await User.create({
        email: admin.email,
        password: admin.password, // Será hasheada automaticamente pelo hook
        type: 'master',
        status: 'ativo',
        name: admin.name,
        accountType: 'multi',
        unitLimit: 999, // Limite alto para Super Admins
        isActive: true
      });

      // Criar empresa para o Super Admin
      await Company.create({
        name: `${admin.name} - SSESMT`,
        cnpj: `${Math.floor(Math.random() * 90000000000000) + 10000000000000}`,
        status: 'ativo',
        UserId: superAdminUser.id
      });

      console.log(`✅ Super Admin criado: ${admin.email}`);
    }

    console.log('\n🎉 Todos os Super Admins foram criados com sucesso!');
    console.log('\n📋 Credenciais de login:');
    console.log('1. eumandoadmin@ssesmt.com / Qw{3}c4nQuiel8bB');
    console.log('2. admincentral@ssesmt.com / ribeiroeyW@*50gwf3"');
    console.log('3. gestao.admin@ssesmt.com / cqUsYsilva10)3-6\\');

  } catch (error) {
    console.error('❌ Erro ao criar Super Admins:', error);
  }
};

// Execute if run directly
if (require.main === module) {
  createSuperAdmins()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { createSuperAdmins };
