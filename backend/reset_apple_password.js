const bcrypt = require('bcrypt');
const { Client } = require('pg');

async function resetApplePassword() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    database: 'ssesmt_dev',
    user: 'postgres',
    password: 'postgres'
  });

  try {
    await client.connect();
    
    // Gerar hash da senha "123456"
    const hashedPassword = await bcrypt.hash('123456', 10);
    
    // Atualizar a senha do usuário apple
    const result = await client.query(
      'UPDATE "Users" SET password = $1 WHERE email = $2',
      [hashedPassword, 'apple@gmail.com']
    );
    
    console.log('✅ Senha do usuário apple@gmail.com resetada para: 123456');
    console.log('📊 Linhas afetadas:', result.rowCount);
    
  } catch (error) {
    console.error('❌ Erro ao resetar senha:', error);
  } finally {
    await client.end();
  }
}

resetApplePassword();
