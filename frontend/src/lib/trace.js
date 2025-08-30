// Utilitário de trace para DEBUG_SST
export const trace = {
  group(label, data) {
    if (import.meta.env.VITE_DEBUG_SST === 'true') {
      console.groupCollapsed(`🔎 ${label} @ ${new Date().toISOString()}`);
      if (data !== undefined) console.log(data);
    }
  },
  
  end() {
    if (import.meta.env.VITE_DEBUG_SST === 'true') {
      console.groupEnd();
    }
  },
  
  info(...args) {
    if (import.meta.env.VITE_DEBUG_SST === 'true') {
      console.log("ℹ️", ...args);
    }
  },
  
  warn(...args) {
    if (import.meta.env.VITE_DEBUG_SST === 'true') {
      console.warn("⚠️", ...args);
    }
  },
  
  error(...args) {
    if (import.meta.env.VITE_DEBUG_SST === 'true') {
      console.error("🛑", ...args);
    }
  },
  
  // Log sempre ativo para operações críticas
  always: {
    info(...args) {
      console.log("ℹ️", ...args);
    },
    warn(...args) {
      console.warn("⚠️", ...args);
    },
    error(...args) {
      console.error("🛑", ...args);
    }
  }
};
