const { User, Company } = require('../src/models');
const bcrypt = require('bcrypt');

const createTestUsers = async () => {
  try {
    console.log('Creating test users...');

    // Limpar usuários existentes
    await User.destroy({ where: {} });
    await Company.destroy({ where: {} });

    // Criar usuário admin (senha será criptografada automaticamente pelo hook)
    const adminUser = await User.create({
      email: 'admin@ssesmt.com',
      password: '123456',
      type: 'master',
      status: 'ativo'
    });

    await Company.create({
      name: 'SSESMT Admin',
      cnpj: '00000000000000',
      status: 'ativo',
      UserId: adminUser.id
    });

    console.log('✅ Admin user created: admin@ssesmt.com / 123456');

    // Criar usuário comum - behringer (senha será criptografada automaticamente pelo hook)
    const behringerUser = await User.create({
      email: 'behringer@example.com',
      password: '123456',
      type: 'common',
      status: 'ativo'
    });

    await Company.create({
      name: 'Empresa behringer',
      cnpj: '72209944273019',
      status: 'ativo',
      UserId: behringerUser.id
    });

    console.log('✅ Behringer user created: behringer@example.com / 123456');

    // Criar usuário comum - usuario (senha será criptografada automaticamente pelo hook)
    const usuarioUser = await User.create({
      email: 'usuario@empresa.com',
      password: '123456',
      type: 'common',
      status: 'ativo'
    });

    await Company.create({
      name: 'Empresa Teste',
      cnpj: '12345678901234',
      status: 'ativo',
      UserId: usuarioUser.id
    });

    console.log('✅ Usuario user created: usuario@empresa.com / 123456');

    console.log('\n🎉 All test users created successfully!');
    console.log('\n📋 Login credentials:');
    console.log('1. admin@ssesmt.com / 123456 (Master)');
    console.log('2. behringer@example.com / 123456 (Common)');
    console.log('3. usuario@empresa.com / 123456 (Common)');

  } catch (error) {
    console.error('❌ Error creating test users:', error);
  }
};

// Execute if run directly
if (require.main === module) {
  createTestUsers()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { createTestUsers };
