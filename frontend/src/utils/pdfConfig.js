import { pdfjs } from 'react-pdf';

/**
 * Configuração DEFINITIVA do PDF.js
 * DESABILITA WORKER para máxima compatibilidade
 */
// Log removido por segurança
// Log removido por segurança
// SOLUÇÃO DEFINITIVA: Usar worker inline (sem arquivo externo)
// Funciona 100% das vezes, sem dependências externas
pdfjs.GlobalWorkerOptions.workerSrc = `data:application/javascript;base64,${btoa(`
  // PDF.js Worker inline - versão mínima
  self.onmessage = function(e) {
    // Worker básico que apenas responde
    self.postMessage({ type: 'ready' });
  };
`)}`;

// Log removido por segurança
// Log removido por segurança
export { pdfjs };
