const { Client } = require('pg');
const { v4: uuidv4 } = require('uuid');

async function createAppleCompany() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    database: 'ssesmt_dev',
    user: 'postgres',
    password: 'postgres'
  });

  try {
    await client.connect();
    
    // Buscar o ID do usuário apple
    const userResult = await client.query(
      'SELECT id FROM "Users" WHERE email = $1',
      ['apple@gmail.com']
    );
    
    if (userResult.rows.length === 0) {
      console.log('❌ Usuário apple@gmail.com não encontrado');
      return;
    }
    
    const userId = userResult.rows[0].id;
    console.log('✅ Usuário apple encontrado:', userId);
    
    // Verificar se já existe uma company para este usuário
    const existingCompany = await client.query(
      'SELECT id FROM "Companies" WHERE "UserId" = $1',
      [userId]
    );
    
    if (existingCompany.rows.length > 0) {
      console.log('✅ Company já existe para o usuário apple:', existingCompany.rows[0].id);
      return;
    }
    
    // Criar nova company
    const companyId = uuidv4();
    const now = new Date().toISOString();
    
    await client.query(`
      INSERT INTO "Companies" (
        id, name, cnpj, status, phone, address, email, 
        "UserId", "createdAt", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
      )
    `, [
      companyId,
      'Apple Company',
      '12345678000199', // CNPJ fictício válido
      'ativo',
      '+5585999999999',
      'Rua das Maçãs, 123 - Cupertino',
      'apple@gmail.com',
      userId,
      now,
      now
    ]);
    
    console.log('✅ Company criada com sucesso!');
    console.log('📊 Company ID:', companyId);
    console.log('📊 Nome: Apple Company');
    console.log('📊 CNPJ: 12345678000199');
    
  } catch (error) {
    console.error('❌ Erro ao criar company:', error);
  } finally {
    await client.end();
  }
}

createAppleCompany();
