import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Shield, Clock, Smartphone, AlertTriangle, CheckCircle } from 'lucide-react';
import useEnhancedSignature from '../hooks/useEnhancedSignature';
import SignaturePad from './SignaturePad';

const EnhancedSignaturePad = ({ 
  documentId, 
  employeeId, 
  onSignatureComplete, 
  onError,
  workLocation = null,
  signatureType = 'delivery',
  userRole = 'common',
  companyId = null 
}) => {
  // Estados locais
  const [signatureImage, setSignatureImage] = useState('');
  const [showAdvancedInfo, setShowAdvancedInfo] = useState(false);
  const [qualityScore, setQualityScore] = useState(null);

  // Hook de assinatura avançada
  const {
    isLoading,
    error,
    signature,
    geolocationStatus,
    features,
    createSignature,
    requestLocationPermission,
    getCurrentLocation,
    prepareSignatureData,
    calculateQualityScore,
    clearState,
    isGeolocationAvailable,
    hasLocationPermission
  } = useEnhancedSignature();

  // Ref para o SignaturePad
  const signaturePadRef = useRef(null);

  /**
   * Solicita permissões necessárias
   */
  const requestPermissions = async () => {
    try {
      if (isGeolocationAvailable && !hasLocationPermission) {
        await requestLocationPermission();
      }
    } catch (error) {
      console.warn('⚠️ Erro ao solicitar permissões:', error);
    }
  };

  /**
   * Atualiza score de qualidade quando dados mudam
   */
  useEffect(() => {
    if (signatureImage && geolocationStatus.currentLocation) {
      const score = calculateQualityScore({
        currentLocation: geolocationStatus.currentLocation,
        workLocation: workLocation
      });
      setQualityScore(score);
    }
  }, [signatureImage, geolocationStatus.currentLocation, workLocation, calculateQualityScore]);

  /**
   * Manipula mudança na assinatura
   */
  const handleSignatureChange = (signature) => {
    setSignatureImage(signature);
  };

  /**
   * Limpa a assinatura
   */
  const handleClearSignature = () => {
    setSignatureImage('');
    setQualityScore(null);
    clearState();
    if (signaturePadRef.current) {
      signaturePadRef.current.clear();
    }
  };

  /**
   * Submete a assinatura
   */
  const handleSubmitSignature = async () => {
    try {
      if (!signatureImage) {
        throw new Error('Assinatura é obrigatória');
      }

      if (!employeeId) {
        throw new Error('ID do funcionário é obrigatório');
      }

      // Para assinaturas de EPI, podemos usar um ID temporário que será substituído depois
      const tempDocumentId = documentId || `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Preparar dados da assinatura
      const baseData = {
        documentId: tempDocumentId,
        employeeId,
        signatureImage,
        signatureType,
        userRole,
        companyId,
        workLocation
      };

      const signatureData = await prepareSignatureData(baseData);

      console.log('📤 Enviando assinatura avançada:', {
        documentId: tempDocumentId,
        employeeId,
        signatureType,
        hasSignatureImage: !!signatureImage,
        signatureImageLength: signatureImage?.length
      });

      // Se não temos documentId real, vamos apenas preparar os dados para envio posterior
      if (!documentId) {
        console.log('📋 DocumentId não fornecido, preparando dados para envio posterior');

        // Retornar dados preparados sem enviar para o backend ainda
        const result = {
          success: true,
          data: {
            signatureImage: signatureImage,
            signatureData: signatureData,
            tempDocumentId: tempDocumentId,
            timestamp: new Date().toISOString(),
            confidence_score: calculateQualityScore(signatureData)?.score || 95
          }
        };

        // Callback de sucesso
        if (onSignatureComplete) {
          onSignatureComplete(result);
        }

        return;
      }

      // Se temos documentId, criar assinatura avançada normalmente
      const result = await createSignature(signatureData);

      // Callback de sucesso
      if (onSignatureComplete) {
        onSignatureComplete(result);
      }

    } catch (error) {
      console.error('❌ Erro ao submeter assinatura:', error);
      if (onError) {
        onError(error);
      }
    }
  };

  /**
   * Renderiza status de geolocalização
   */
  const renderLocationStatus = () => {
    if (!isGeolocationAvailable) {
      return (
        <div className="flex items-center text-gray-500 text-sm">
          <MapPin className="w-4 h-4 mr-2" />
          <span>Geolocalização não disponível</span>
        </div>
      );
    }

    if (!hasLocationPermission) {
      return (
        <div className="flex items-center justify-between">
          <div className="flex items-center text-amber-600 text-sm">
            <MapPin className="w-4 h-4 mr-2" />
            <span>Permissão de localização necessária</span>
          </div>
          <button
            onClick={requestPermissions}
            className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded hover:bg-amber-200"
            disabled={isLoading}
          >
            Permitir
          </button>
        </div>
      );
    }

    if (geolocationStatus.currentLocation) {
      const quality = geolocationStatus.currentLocation.accuracy <= 20 ? 'boa' : 'razoável';
      return (
        <div className="flex items-center text-green-600 text-sm">
          <CheckCircle className="w-4 h-4 mr-2" />
          <span>Localização obtida ({quality} precisão)</span>
        </div>
      );
    }

    if (geolocationStatus.error) {
      return (
        <div className="flex items-center text-red-600 text-sm">
          <AlertTriangle className="w-4 h-4 mr-2" />
          <span>Erro na localização: {geolocationStatus.error}</span>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-between">
        <div className="flex items-center text-blue-600 text-sm">
          <MapPin className="w-4 h-4 mr-2" />
          <span>Obtendo localização...</span>
        </div>
        <button
          onClick={getCurrentLocation}
          className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200"
          disabled={isLoading}
        >
          Tentar novamente
        </button>
      </div>
    );
  };

  /**
   * Renderiza score de qualidade
   */
  const renderQualityScore = () => {
    if (!qualityScore) return null;

    const getScoreColor = (score) => {
      if (score >= 80) return 'text-green-600 bg-green-100';
      if (score >= 60) return 'text-blue-600 bg-blue-100';
      if (score >= 40) return 'text-amber-600 bg-amber-100';
      return 'text-red-600 bg-red-100';
    };

    return (
      <div className="mt-4 p-3 border rounded-lg bg-gray-50">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center">
            <Shield className="w-4 h-4 mr-2 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Qualidade da Assinatura</span>
          </div>
          <div className={`px-2 py-1 rounded text-xs font-medium ${getScoreColor(qualityScore.score)}`}>
            {qualityScore.score}% ({qualityScore.level})
          </div>
        </div>
        <div className="text-xs text-gray-600">
          <div>Fatores incluídos:</div>
          <ul className="list-disc list-inside mt-1">
            {qualityScore.factors.map((factor, index) => (
              <li key={index}>{factor}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  /**
   * Renderiza informações avançadas
   */
  const renderAdvancedInfo = () => {
    if (!showAdvancedInfo) return null;

    return (
      <div className="mt-4 p-3 border rounded-lg bg-blue-50">
        <h4 className="text-sm font-medium text-blue-800 mb-2">Recursos Avançados</h4>
        
        <div className="space-y-2 text-xs">
          {/* Timestamp */}
          <div className="flex items-center">
            <Clock className="w-3 h-3 mr-2 text-blue-600" />
            <span className="text-blue-700">Timestamp preciso com sincronização</span>
            <CheckCircle className="w-3 h-3 ml-auto text-green-500" />
          </div>

          {/* Geolocalização */}
          <div className="flex items-center">
            <MapPin className="w-3 h-3 mr-2 text-blue-600" />
            <span className="text-blue-700">Geolocalização GPS</span>
            {isGeolocationAvailable && hasLocationPermission ? (
              <CheckCircle className="w-3 h-3 ml-auto text-green-500" />
            ) : (
              <AlertTriangle className="w-3 h-3 ml-auto text-amber-500" />
            )}
          </div>

          {/* Device Fingerprint */}
          <div className="flex items-center">
            <Smartphone className="w-3 h-3 mr-2 text-blue-600" />
            <span className="text-blue-700">Identificação do dispositivo</span>
            <CheckCircle className="w-3 h-3 ml-auto text-green-500" />
          </div>

          {/* Integridade */}
          <div className="flex items-center">
            <Shield className="w-3 h-3 mr-2 text-blue-600" />
            <span className="text-blue-700">Verificação de integridade</span>
            <CheckCircle className="w-3 h-3 ml-auto text-green-500" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Assinatura Digital Avançada</h3>
        <button
          onClick={() => setShowAdvancedInfo(!showAdvancedInfo)}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          {showAdvancedInfo ? 'Ocultar' : 'Mostrar'} detalhes
        </button>
      </div>

      {/* Status de recursos */}
      <div className="space-y-2">
        {renderLocationStatus()}
      </div>

      {/* Informações avançadas */}
      {renderAdvancedInfo()}

      {/* Pad de assinatura */}
      <div className="border rounded-lg p-4">
        <SignaturePad
          ref={signaturePadRef}
          onSignatureChange={handleSignatureChange}
          width={400}
          height={200}
        />
      </div>

      {/* Score de qualidade */}
      {renderQualityScore()}

      {/* Erro */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <AlertTriangle className="w-4 h-4 mr-2 text-red-600" />
            <span className="text-sm text-red-700">{error}</span>
          </div>
        </div>
      )}

      {/* Botões de ação */}
      <div className="flex justify-between">
        <button
          onClick={handleClearSignature}
          className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          disabled={isLoading}
        >
          Limpar
        </button>
        
        <button
          onClick={handleSubmitSignature}
          disabled={!signatureImage || isLoading}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Processando...
            </>
          ) : (
            <>
              <Shield className="w-4 h-4 mr-2" />
              Assinar com Segurança
            </>
          )}
        </button>
      </div>

      {/* Informações de segurança */}
      <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
        <div className="flex items-center mb-1">
          <Shield className="w-3 h-3 mr-1" />
          <span className="font-medium">Assinatura Segura</span>
        </div>
        <p>
          Esta assinatura inclui timestamp preciso, geolocalização (quando disponível), 
          identificação do dispositivo e verificação de integridade para máxima segurança jurídica.
        </p>
      </div>
    </div>
  );
};

export default EnhancedSignaturePad;
