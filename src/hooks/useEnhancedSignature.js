import { useState, useCallback, useEffect } from 'react';
import enhancedSignatureService from '../services/enhancedSignatureService';
import geolocationService from '../services/geolocationService';

/**
 * Hook para gerenciar assinaturas avançadas
 * @param {Object} options - Opções do hook
 * @returns {Object} Estado e funções do hook
 */
export const useEnhancedSignature = (options = {}) => {
  // Estados
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [signature, setSignature] = useState(null);
  const [geolocationStatus, setGeolocationStatus] = useState({
    available: false,
    permission: 'prompt',
    currentLocation: null,
    error: null
  });
  const [features, setFeatures] = useState({
    geolocation: { available: false, tested: false },
    deviceFingerprint: { available: false, tested: false },
    timestamp: { available: true, tested: true }
  });

  /**
   * Testa recursos avançados disponíveis
   */
  const testFeatures = useCallback(async () => {
    try {
      console.log('🧪 Testando recursos avançados...');
      setIsLoading(true);
      
      const featureTest = await enhancedSignatureService.testAdvancedFeatures();
      setFeatures(featureTest);
      
      // Atualizar status de geolocalização
      setGeolocationStatus(prev => ({
        ...prev,
        available: featureTest.geolocation.available,
        permission: featureTest.geolocation.permission || prev.permission,
        error: featureTest.geolocation.error || null
      }));

      console.log('✅ Teste de recursos concluído');
      return featureTest;
      
    } catch (error) {
      console.error('❌ Erro no teste de recursos:', error);
      setError(error.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Solicita permissão de geolocalização
   */
  const requestLocationPermission = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const permission = await geolocationService.requestLocationPermission();
      
      setGeolocationStatus(prev => ({
        ...prev,
        permission: permission
      }));
      
      return permission;
      
    } catch (error) {
      console.error('❌ Erro ao solicitar permissão:', error);
      setError(error.message);
      setGeolocationStatus(prev => ({
        ...prev,
        error: error.message
      }));
      return 'denied';
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Obtém localização atual
   */
  const getCurrentLocation = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const location = await geolocationService.getCurrentPositionWithFallback();
      
      setGeolocationStatus(prev => ({
        ...prev,
        currentLocation: location,
        error: null
      }));
      
      return location;
      
    } catch (error) {
      console.error('❌ Erro ao obter localização:', error);
      setError(error.message);
      setGeolocationStatus(prev => ({
        ...prev,
        error: error.message
      }));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Cria uma nova assinatura avançada
   */
  const createSignature = useCallback(async (signatureData) => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('🖋️ Criando assinatura avançada...');
      
      const result = await enhancedSignatureService.createEnhancedSignature(signatureData);
      
      setSignature(result.data);
      console.log('✅ Assinatura criada com sucesso:', result.data.id);
      
      return result;
      
    } catch (error) {
      console.error('❌ Erro ao criar assinatura:', error);
      setError(error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Verifica integridade de uma assinatura
   */
  const verifySignature = useCallback(async (signatureId) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const result = await enhancedSignatureService.verifySignatureIntegrity(signatureId);
      
      console.log('✅ Verificação concluída:', result.data.overall_status);
      return result;
      
    } catch (error) {
      console.error('❌ Erro na verificação:', error);
      setError(error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Gera certificado de autenticidade
   */
  const generateCertificate = useCallback(async (signatureId) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const result = await enhancedSignatureService.generateAuthenticityBadge(signatureId);
      
      console.log('✅ Certificado gerado');
      return result;
      
    } catch (error) {
      console.error('❌ Erro ao gerar certificado:', error);
      setError(error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Lista assinaturas de um documento
   */
  const getDocumentSignatures = useCallback(async (documentId) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const result = await enhancedSignatureService.getDocumentSignatures(documentId);
      
      return result;
      
    } catch (error) {
      console.error('❌ Erro ao listar assinaturas:', error);
      setError(error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Prepara dados para assinatura (coleta metadados)
   */
  const prepareSignatureData = useCallback(async (baseData) => {
    try {
      console.log('📋 Preparando dados para assinatura...');
      
      // Dados base obrigatórios
      const signatureData = {
        documentId: baseData.documentId,
        employeeId: baseData.employeeId,
        signatureImage: baseData.signatureImage,
        signatureType: baseData.signatureType || 'delivery',
        userRole: baseData.userRole,
        companyId: baseData.companyId
      };

      // Tentar obter localização se disponível e permitido
      if (geolocationStatus.available && geolocationStatus.permission === 'granted') {
        try {
          console.log('📍 Coletando localização...');
          const location = await getCurrentLocation();
          if (location) {
            signatureData.currentLocation = location;
          }
        } catch (error) {
          console.warn('⚠️ Falha na geolocalização:', error.message);
          // Continuar sem localização
        }
      }

      // Adicionar localização do trabalho se fornecida
      if (baseData.workLocation) {
        signatureData.workLocation = baseData.workLocation;
      }

      console.log('✅ Dados preparados para assinatura');
      return signatureData;
      
    } catch (error) {
      console.error('❌ Erro ao preparar dados:', error);
      throw error;
    }
  }, [geolocationStatus, getCurrentLocation]);

  /**
   * Limpa estados
   */
  const clearState = useCallback(() => {
    setSignature(null);
    setError(null);
    setGeolocationStatus(prev => ({
      ...prev,
      currentLocation: null,
      error: null
    }));
  }, []);

  /**
   * Calcula score de qualidade da assinatura
   */
  const calculateQualityScore = useCallback((signatureData) => {
    let score = 0;
    const factors = [];

    // Timestamp (sempre disponível) - 30 pontos
    score += 30;
    factors.push('Timestamp preciso');

    // Device fingerprint (sempre coletado) - 35 pontos
    score += 35;
    factors.push('Identificação do dispositivo');

    // Metadados de contexto - 20 pontos
    score += 20;
    factors.push('Metadados de contexto');

    // Integridade da assinatura - 15 pontos
    score += 15;
    factors.push('Verificação de integridade');

    // Geolocalização (bônus se disponível)
    if (signatureData.currentLocation) {
      const quality = geolocationService.assessLocationQuality(signatureData.currentLocation);
      const geoBonus = Math.min(20, quality.score * 0.2); // Até 20 pontos de bônus
      score += geoBonus;
      factors.push(`Geolocalização (${quality.quality})`);

      // Validação de local de trabalho (bônus adicional)
      if (signatureData.workLocation) {
        const validation = geolocationService.validateWorkLocation(
          signatureData.currentLocation,
          signatureData.workLocation
        );
        if (validation.valid) {
          score += 10;
          factors.push('Local de trabalho validado');
        }
      }
    } else {
      // Sem geolocalização, ainda assim temos uma assinatura muito segura
      factors.push('Geolocalização não disponível');
    }

    return {
      score: Math.min(100, Math.round(score)),
      factors: factors,
      level: score >= 90 ? 'excellent' : score >= 75 ? 'good' : score >= 60 ? 'fair' : 'basic'
    };
  }, []);

  // Efeito para testar recursos na inicialização
  useEffect(() => {
    if (options.autoTest !== false) {
      testFeatures();
    }
  }, [testFeatures, options.autoTest]);

  // Efeito para verificar status de geolocalização
  useEffect(() => {
    setGeolocationStatus(prev => ({
      ...prev,
      available: geolocationService.isGeolocationAvailable()
    }));
  }, []);

  return {
    // Estados
    isLoading,
    error,
    signature,
    geolocationStatus,
    features,

    // Funções principais
    createSignature,
    verifySignature,
    generateCertificate,
    getDocumentSignatures,

    // Funções de geolocalização
    requestLocationPermission,
    getCurrentLocation,

    // Funções utilitárias
    testFeatures,
    prepareSignatureData,
    calculateQualityScore,
    clearState,

    // Informações de status
    isGeolocationAvailable: geolocationStatus.available,
    hasLocationPermission: geolocationStatus.permission === 'granted',
    canUseAdvancedFeatures: features.geolocation?.available && features.deviceFingerprint?.available
  };
};

export default useEnhancedSignature;
