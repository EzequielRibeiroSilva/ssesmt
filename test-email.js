const nodemailer = require('nodemailer');

// Configuração do email
const transporter = nodemailer.createTransporter({
  service: 'gmail',
  auth: {
    user: 'sistemassesmt@gmail.com',
    pass: 'cnqr ylye pwgx lnun'
  }
});

// Teste de envio
async function testEmail() {
  try {
    console.log('🧪 Testando envio de email...');
    
    const result = await transporter.sendMail({
      from: 'sistemassesmt@gmail.com',
      to: 'ribeirosilvaquielpublico@gmail.com',
      subject: 'Teste SSESMT - Confirmação de Email',
      html: `
        <h2>✅ Sistema de Email Funcionando!</h2>
        <p>Este é um teste para confirmar que o sistema de email do SSESMT está funcionando corretamente.</p>
        <p><strong>Data/Hora:</strong> ${new Date().toLocaleString('pt-BR')}</p>
        <p><strong>Servidor:</strong> Produção (147.93.146.61)</p>
      `
    });
    
    console.log('✅ Email enviado com sucesso!');
    console.log('📧 Message ID:', result.messageId);
    console.log('📤 Response:', result.response);
    
  } catch (error) {
    console.error('❌ Erro ao enviar email:', error);
  }
}

testEmail();
