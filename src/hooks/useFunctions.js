import { useState, useCallback } from 'react';
import api from '@/services/api';
import { useToast } from '@/hooks/use-toast';

export const useFunctions = () => {
  const [functions, setFunctions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const { toast } = useToast();

  const loadFunctions = useCallback(async () => {
    try {
      setLoading(true);
      
      // Forçar uma nova requisição sem cache
      const timestamp = Date.now();
      const response = await api.get(`/functions?_t=${timestamp}`, {
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      
      console.log('🔍 Carregando funções:', response.data.data);
      
      // Garantir que os dados são atualizados
      const functionsData = response.data.data || [];
      setFunctions(functionsData);
      setRefreshKey(prev => prev + 1);
      
      return functionsData;
    } catch (error) {
      console.error('Erro ao carregar funções:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as funções",
        variant: "destructive",
      });
      return [];
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const refreshFunctions = useCallback(() => {
    return loadFunctions();
  }, [loadFunctions]);

  return {
    functions,
    loading,
    refreshKey,
    loadFunctions,
    refreshFunctions
  };
};
