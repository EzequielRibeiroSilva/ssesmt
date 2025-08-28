import { useState, useCallback } from 'react';
import api from '@/services/api';
import { useToast } from '@/hooks/use-toast';

export const useFunctions = (unitId = null) => {
  const [functions, setFunctions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const { toast } = useToast();

  const loadFunctions = useCallback(async () => {
    try {
      setLoading(true);

      // 🔥 CORREÇÃO CRÍTICA: Construir URL com unitId se fornecido
      let url = '/functions';
      const params = [];

      if (unitId) params.push(`unitId=${unitId}`);
      params.push(`_t=${Date.now()}`); // Timestamp para evitar cache

      if (params.length > 0) {
        url += `?${params.join('&')}`;
      }

      console.log('🔍 [useFunctions] Carregando funções:', { unitId, url });

      const response = await api.get(url);
      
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
  }, [toast, unitId]);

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
