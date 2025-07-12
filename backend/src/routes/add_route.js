const fs = require('fs');

// Ler o arquivo de rotas
let content = fs.readFileSync('epi.routes.js', 'utf8');

// Nova rota para buscar dados da ficha
const newRoute = `
router.get(
  '/delivery/employee/:employeeId/form-data',
  authenticate,
  apiLimiter,
  epiController.getEmployeeEPIFormData
);
`;

// Encontrar onde inserir a nova rota (antes da rota generate-pdf)
const insertPosition = content.indexOf('router.get(\n  \'/delivery/employee/:employeeId/generate-pdf\'');
if (insertPosition === -1) {
  throw new Error('Não foi possível encontrar posição para inserir a nova rota');
}

// Inserir a nova rota
content = content.slice(0, insertPosition) + newRoute + '\n' + content.slice(insertPosition);

// Salvar o arquivo
fs.writeFileSync('epi.routes.js', content);
console.log('✅ Nova rota de dados adicionada com sucesso!');
