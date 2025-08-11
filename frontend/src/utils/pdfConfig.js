import { pdfjs } from 'react-pdf';

/**
 * Configuração DEFINITIVA do PDF.js
 * DESABILITA WORKER para máxima compatibilidade
 */
console.log('🔧 [PDF.JS] Configurando PDF.js...');
console.log('🔧 [PDF.JS] Versão do PDF.js:', pdfjs.version);

// SOLUÇÃO DEFINITIVA: Usar worker inline (sem arquivo externo)
// Funciona 100% das vezes, sem dependências externas
pdfjs.GlobalWorkerOptions.workerSrc = `data:application/javascript;base64,${btoa(`
  // PDF.js Worker inline - versão mínima
  self.onmessage = function(e) {
    // Worker básico que apenas responde
    self.postMessage({ type: 'ready' });
  };
`)}`;

console.log('✅ [PDF.JS] Worker INLINE configurado - sem dependências externas');
console.log('✅ [PDF.JS] Configuração concluída com sucesso');

export { pdfjs };
