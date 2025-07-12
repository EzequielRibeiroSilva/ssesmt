const fs = require('fs');

// Ler o arquivo
let content = fs.readFileSync('epi.controller.js', 'utf8');

// Substituir TODAS as ocorrências de res.send(pdfBuffer)
content = content.replace(
  /return res\.send\(pdfBuffer\);/g,
  `// CORREÇÃO CRÍTICA: Enviar PDF como binário para evitar serialização JSON
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer, 'binary');`
);

// Salvar o arquivo
fs.writeFileSync('epi.controller.js', content);
console.log('✅ Correção aplicada com sucesso em TODAS as ocorrências!');
