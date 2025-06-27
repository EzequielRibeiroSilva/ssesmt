import { useState, useEffect, useCallback } from 'react';
import caepiService from '../services/caepi.service';

/**
 * Hook personalizado para validação automática de C.A.s
 */
const useCAValidation = (equipments = []) => {
  const [validationResults, setValidationResults] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastValidation, setLastValidation] = useState(null);

  /**
   * Valida um único EPI
   */
  const validateSingleCA = useCallback(async (ca, equipmentId) => {
    try {
      const result = await caepiService.validateCertificate(ca);
      
      setValidationResults(prev => ({
        ...prev,
        [equipmentId]: {
          ca,
          validation: result.data,
          timestamp: new Date(),
          error: null
        }
      }));

      return result.data;
    } catch (error) {
      const errorResult = {
        ca,
        validation: {
          valid: false,
          status: 'ERROR',
          message: 'Erro na validação'
        },
        timestamp: new Date(),
        error: error.message
      };

      setValidationResults(prev => ({
        ...prev,
        [equipmentId]: errorResult
      }));

      return errorResult.validation;
    }
  }, []);

  /**
   * Valida todos os EPIs da lista
   */
  const validateAllEquipments = useCallback(async () => {
    if (!equipments || equipments.length === 0) {
      setValidationResults({});
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const results = {};
      
      // Validar em lotes para não sobrecarregar a API
      const batchSize = 5;
      for (let i = 0; i < equipments.length; i += batchSize) {
        const batch = equipments.slice(i, i + batchSize);
        
        const batchPromises = batch.map(async (equipment) => {
          try {
            const validation = await validateSingleCA(equipment.ca, equipment.id);
            return {
              equipmentId: equipment.id,
              ca: equipment.ca,
              validation,
              timestamp: new Date(),
              error: null
            };
          } catch (error) {
            return {
              equipmentId: equipment.id,
              ca: equipment.ca,
              validation: {
                valid: false,
                status: 'ERROR',
                message: 'Erro na validação'
              },
              timestamp: new Date(),
              error: error.message
            };
          }
        });

        const batchResults = await Promise.all(batchPromises);
        
        batchResults.forEach(result => {
          results[result.equipmentId] = result;
        });

        // Pequena pausa entre lotes para não sobrecarregar
        if (i + batchSize < equipments.length) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      setValidationResults(results);
      setLastValidation(new Date());
    } catch (error) {
      setError(error.message);
      console.error('Erro na validação em lote:', error);
    } finally {
      setLoading(false);
    }
  }, [equipments, validateSingleCA]);

  /**
   * Valida todos os EPIs da empresa usando a API
   */
  const validateCompanyEquipments = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await caepiService.validateCompanyEquipments();
      
      if (response.success) {
        const results = {};
        
        response.data.results.forEach(result => {
          results[result.equipmentId] = {
            ca: result.ca,
            validation: result.validation,
            timestamp: new Date(),
            error: null
          };
        });

        setValidationResults(results);
        setLastValidation(new Date());
        
        return response.data;
      } else {
        throw new Error(response.message);
      }
    } catch (error) {
      setError(error.message);
      console.error('Erro na validação da empresa:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Limpa os resultados de validação
   */
  const clearValidations = useCallback(() => {
    setValidationResults({});
    setError(null);
    setLastValidation(null);
  }, []);

  /**
   * Obtém o resultado de validação para um EPI específico
   */
  const getValidationForEquipment = useCallback((equipmentId) => {
    return validationResults[equipmentId] || null;
  }, [validationResults]);

  /**
   * Verifica se um EPI tem problemas de validação
   */
  const hasValidationIssues = useCallback((equipmentId) => {
    const result = validationResults[equipmentId];
    return result && (!result.validation.valid || result.error);
  }, [validationResults]);

  /**
   * Conta EPIs por status de validação
   */
  const getValidationStats = useCallback(() => {
    const stats = {
      total: Object.keys(validationResults).length,
      valid: 0,
      expired: 0,
      inactive: 0,
      notFound: 0,
      error: 0
    };

    Object.values(validationResults).forEach(result => {
      if (result.error) {
        stats.error++;
      } else {
        switch (result.validation.status) {
          case 'VALID':
            stats.valid++;
            break;
          case 'EXPIRED':
            stats.expired++;
            break;
          case 'INACTIVE':
            stats.inactive++;
            break;
          case 'NOT_FOUND':
            stats.notFound++;
            break;
          default:
            stats.error++;
        }
      }
    });

    return stats;
  }, [validationResults]);

  /**
   * Obtém EPIs com problemas
   */
  const getProblematicEquipments = useCallback(() => {
    return Object.entries(validationResults)
      .filter(([_, result]) => !result.validation.valid || result.error)
      .map(([equipmentId, result]) => ({
        equipmentId,
        ...result
      }));
  }, [validationResults]);

  /**
   * Verifica se a validação está desatualizada (mais de 1 hora)
   */
  const isValidationStale = useCallback(() => {
    if (!lastValidation) return true;
    
    const oneHour = 60 * 60 * 1000;
    return (new Date() - lastValidation) > oneHour;
  }, [lastValidation]);

  // Efeito para validação automática quando a lista de equipamentos muda
  useEffect(() => {
    if (equipments && equipments.length > 0 && isValidationStale()) {
      // Validar automaticamente apenas se não há validação recente
      const timer = setTimeout(() => {
        validateAllEquipments();
      }, 1000); // Delay para evitar múltiplas chamadas

      return () => clearTimeout(timer);
    }
  }, [equipments, validateAllEquipments, isValidationStale]);

  return {
    validationResults,
    loading,
    error,
    lastValidation,
    validateSingleCA,
    validateAllEquipments,
    validateCompanyEquipments,
    clearValidations,
    getValidationForEquipment,
    hasValidationIssues,
    getValidationStats,
    getProblematicEquipments,
    isValidationStale
  };
};

export default useCAValidation;
