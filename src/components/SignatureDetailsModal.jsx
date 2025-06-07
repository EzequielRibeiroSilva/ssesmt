import React, { useState, useEffect } from 'react';
import { 
  X, 
  Shield, 
  MapPin, 
  Clock, 
  Smartphone, 
  CheckCircle, 
  AlertTriangle, 
  Download,
  Eye,
  RefreshCw
} from 'lucide-react';
import enhancedSignatureService from '../services/enhancedSignatureService';
import SignatureLocationMap from './SignatureLocationMap';
import SignatureTimeline from './SignatureTimeline';

const SignatureDetailsModal = ({ 
  signatureId, 
  isOpen, 
  onClose 
}) => {
  const [signature, setSignature] = useState(null);
  const [verification, setVerification] = useState(null);
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [error, setError] = useState(null);

  // Carregar dados da assinatura
  useEffect(() => {
    if (isOpen && signatureId) {
      loadSignatureData();
    }
  }, [isOpen, signatureId]);

  const loadSignatureData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Carregar dados básicos da assinatura
      const signatureData = await enhancedSignatureService.getSignatureById(signatureId);
      setSignature(signatureData.data);

      // Carregar verificação de integridade
      const verificationData = await enhancedSignatureService.verifySignatureIntegrity(signatureId);
      setVerification(verificationData.data);

      // Carregar certificado de autenticidade
      const certificateData = await enhancedSignatureService.generateAuthenticityBadge(signatureId);
      setCertificate(certificateData.data);

    } catch (error) {
      console.error('❌ Erro ao carregar dados da assinatura:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAgain = async () => {
    try {
      setLoading(true);
      const verificationData = await enhancedSignatureService.verifySignatureIntegrity(signatureId);
      setVerification(verificationData.data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified':
      case 'verificada': return 'text-green-600 bg-green-100';
      case 'tampered': return 'text-red-600 bg-red-100';
      case 'suspicious': return 'text-amber-600 bg-amber-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'verified':
      case 'verificada': return <CheckCircle className="w-4 h-4" />;
      case 'tampered': return <AlertTriangle className="w-4 h-4" />;
      case 'suspicious': return <AlertTriangle className="w-4 h-4" />;
      default: return <Eye className="w-4 h-4" />;
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'Não disponível';
    return new Date(timestamp).toLocaleString('pt-BR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatCoordinates = (lat, lng) => {
    if (!lat || !lng) return 'Não disponível';
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  };

  const translateStatus = (status) => {
    switch (status) {
      case 'verified': return 'Verificada';
      case 'verificada': return 'Verificada';
      case 'tampered': return 'Violada';
      case 'suspicious': return 'Suspeita';
      default: return status;
    }
  };

  const renderOverviewTab = () => {
    // Detectar se é assinatura legada
    const isLegacy = signature?.isLegacy || !signature?.timestampData;

    return (
      <div className="space-y-6">
        {/* Status Geral */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Status da Assinatura</h3>
            {isLegacy && (
              <div className="flex items-center px-2 py-1 text-xs bg-amber-100 text-amber-800 rounded">
                Sistema Legado
              </div>
            )}
            <button
              onClick={handleVerifyAgain}
              disabled={loading}
              className="flex items-center px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Verificar Novamente
            </button>
          </div>

          {verification && (
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center">
                <div className={`flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(verification.overall_status)}`}>
                  {getStatusIcon(verification.overall_status)}
                  <span className="ml-2">{translateStatus(verification.overall_status)}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500">Confiança</div>
                <div className="text-lg font-semibold text-gray-900">
                  {verification.confidence_score || 0}%
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Informações Básicas */}
        <div className="grid grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">Informações Temporais</h4>
            <div className="space-y-2">
              <div className="flex items-center text-sm">
                <Clock className="w-4 h-4 mr-2 text-gray-400" />
                <span className="text-gray-600">Assinado em:</span>
                <span className="ml-2 font-medium">
                  {isLegacy
                    ? formatTimestamp(signature?.timestamp || signature?.createdAt)
                    : formatTimestamp(signature?.timestampData?.utc || signature?.timestamp?.utc)
                  }
                </span>
              </div>
              <div className="text-xs text-gray-500 ml-6">
                Fuso horário: {isLegacy
                  ? 'America/Sao_Paulo (Sistema Legado)'
                  : (signature?.timestampData?.timezone || signature?.timestamp?.timezone || 'Não disponível')
                }
              </div>
              <div className="text-xs text-gray-500 ml-6">
                Precisão: {isLegacy
                  ? 'Baseado na data de criação'
                  : (signature?.timestampData?.precision || signature?.timestamp?.precision || 'Não disponível')
                }
              </div>
              {isLegacy && (
                <div className="text-xs text-amber-600 ml-6">
                  ⚠️ Assinatura do sistema legado - dados temporais limitados
                </div>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">Localização</h4>
            <div className="space-y-3">
              {signature?.geolocationData || signature?.geolocation ? (
                <>
                  {/* Endereço se disponível */}
                  {(() => {
                    const geoData = signature?.geolocationData || signature?.geolocation;
                    const address = geoData?.address;
                    const hasRealAddress = address?.geocoding_source === 'nominatim' && address?.formatted_address && !address?.coordinates_only;

                    if (hasRealAddress) {
                      return (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                          <div className="flex items-start">
                            <MapPin className="w-4 h-4 mr-2 text-green-600 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-green-800 mb-1">Endereço Identificado</p>
                              <p className="text-sm text-green-700">{address.formatted_address}</p>
                              <div className="flex items-center mt-2 space-x-4 text-xs text-green-600">
                                <span>Confiança: <span className="capitalize">{address.confidence}</span></span>
                                <span>Fonte: OpenStreetMap</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    } else {
                      return (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                          <div className="flex items-start">
                            <MapPin className="w-4 h-4 mr-2 text-amber-600 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-amber-800 mb-1">Endereço Não Identificado</p>
                              <p className="text-sm text-amber-700">Apenas coordenadas GPS disponíveis</p>
                              {address?.error && (
                                <p className="text-xs text-amber-600 mt-1">Erro: {address.error}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }
                  })()}

                  {/* Coordenadas */}
                  <div className="space-y-2">
                    <div className="flex items-center text-sm">
                      <span className="text-gray-600">Coordenadas GPS:</span>
                    </div>
                    <div className="text-xs font-mono ml-4 bg-gray-50 p-2 rounded">
                      {formatCoordinates(
                        signature?.geolocationData?.coordinates?.latitude || signature?.geolocation?.coordinates?.latitude,
                        signature?.geolocationData?.coordinates?.longitude || signature?.geolocation?.coordinates?.longitude
                      )}
                    </div>
                    <div className="text-xs text-gray-500 ml-4">
                      Precisão: ±{signature?.geolocationData?.coordinates?.accuracy || signature?.geolocation?.coordinates?.accuracy || 'N/A'}m
                    </div>
                  </div>

                  {/* Validação de área de trabalho */}
                  {(signature?.geolocationData?.validation?.within_work_area || signature?.geolocation?.validation?.within_work_area) && (
                    <div className="flex items-center text-sm text-green-600 bg-green-50 p-2 rounded">
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Localização validada dentro da área de trabalho
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-1">
                  <div className="text-sm text-gray-500 bg-gray-50 p-3 rounded">Localização não disponível</div>
                  {isLegacy && (
                    <div className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
                      ⚠️ Geolocalização não era capturada no sistema legado
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dispositivo */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-3">Dispositivo</h4>
          <div className="bg-gray-50 p-3 rounded">
            {isLegacy ? (
              <div className="space-y-2">
                <div className="flex items-center text-sm">
                  <Smartphone className="w-4 h-4 mr-2 text-gray-400" />
                  <span className="font-medium text-gray-600">Sistema Legado</span>
                </div>
                <div className="text-xs text-gray-500">
                  Impressão digital: sistema-legado-{signature?.deviceFingerprint?.substring(0, 8) || 'unknown'}
                </div>
                <div className="text-xs text-amber-600">
                  ⚠️ Metadados de dispositivo não eram coletados no sistema legado
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center text-sm mb-2">
                  <Smartphone className="w-4 h-4 mr-2 text-gray-400" />
                  <span className="font-medium">
                    {signature?.contextMetadata?.device?.browser?.name || signature?.context?.device?.browser?.name || 'Navegador'} - {signature?.contextMetadata?.device?.platform || signature?.context?.device?.platform || 'Plataforma'}
                  </span>
                </div>
                <div className="text-xs text-gray-500">
                  Impressão digital: {(signature?.contextMetadata?.fingerprint || signature?.context?.device?.fingerprint)?.substring(0, 16) || 'Não disponível'}...
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderIntegrityTab = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-gray-900">Verificação de Integridade</h3>
      
      {verification?.details && (
        <div className="space-y-4">
          {Object.entries(verification.details).map(([key, detail]) => (
            <div key={key} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-900 capitalize">
                  {key.replace('_', ' ')}
                </h4>
                <div className={`flex items-center px-2 py-1 rounded text-xs font-medium ${
                  detail.valid ? 'text-green-600 bg-green-100' : 'text-red-600 bg-red-100'
                }`}>
                  {detail.valid ? <CheckCircle className="w-3 h-3 mr-1" /> : <AlertTriangle className="w-3 h-3 mr-1" />}
                  {detail.valid ? 'Válido' : 'Inválido'}
                </div>
              </div>
              
              {detail.error ? (
                <div className="text-sm text-red-600">{detail.error}</div>
              ) : (
                <div className="space-y-1">
                  <div className="text-xs text-gray-500">
                    Código atual: <span className="font-mono">{detail.current_hash?.substring(0, 32)}...</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    Código armazenado: <span className="font-mono">{detail.stored_hash?.substring(0, 32)}...</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {verification?.issues && verification.issues.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h4 className="font-medium text-red-800 mb-2">Problemas Detectados:</h4>
          <ul className="list-disc list-inside text-sm text-red-700">
            {verification.issues.map((issue, index) => (
              <li key={index}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const renderLocationTab = () => {
    const isLegacy = signature?.isLegacy || !signature?.geolocationData;
    const geolocationData = signature?.geolocationData || signature?.geolocation;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">Localização da Assinatura</h3>
          {isLegacy && (
            <div className="flex items-center px-2 py-1 text-xs bg-amber-100 text-amber-800 rounded">
              Sistema Legado
            </div>
          )}
        </div>

        {geolocationData ? (
          <SignatureLocationMap
            geolocationData={geolocationData}
            workLocation={geolocationData?.validation?.work_location}
            height="400px"
          />
        ) : (
          <div className="text-center py-12 text-gray-500">
            <MapPin className="w-12 h-12 mx-auto mb-4" />
            <p>Dados de localização não disponíveis</p>
            {isLegacy ? (
              <div className="space-y-2 mt-4">
                <p className="text-sm text-amber-600">
                  ⚠️ Esta assinatura foi criada no sistema legado
                </p>
                <p className="text-xs text-gray-500">
                  O sistema legado não capturava dados de geolocalização para as assinaturas
                </p>
              </div>
            ) : (
              <p className="text-sm mt-2">Esta assinatura foi criada sem captura de geolocalização</p>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderTimelineTab = () => (
    <div className="space-y-6">
      <SignatureTimeline
        signature={signature}
        verification={verification}
      />
    </div>
  );

  const renderCertificateTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Certificado de Autenticidade</h3>
        <button className="flex items-center px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
          <Download className="w-4 h-4 mr-1" />
          Baixar PDF
        </button>
      </div>

      {certificate && (
        <div className="border-2 border-blue-200 rounded-lg p-6 bg-blue-50">
          <div className="text-center mb-6">
            <Shield className="w-12 h-12 mx-auto text-blue-600 mb-2" />
            <h4 className="text-xl font-bold text-blue-800">Certificado de Autenticidade Digital</h4>
            <p className="text-sm text-blue-600">Sistema SSESMT - Assinatura Verificada</p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>ID da Assinatura:</strong><br />
              <span className="font-mono text-xs">{signatureId}</span>
            </div>
            <div>
              <strong>Data de Verificação:</strong><br />
              {formatTimestamp(certificate.generated_at)}
            </div>
            <div>
              <strong>Status:</strong><br />
              <span className={`font-medium ${(verification?.overall_status === 'verified' || verification?.overall_status === 'verificada') ? 'text-green-600' : 'text-red-600'}`}>
                {translateStatus(verification?.overall_status)}
              </span>
            </div>
            <div>
              <strong>Nível de Confiança:</strong><br />
              <span className="font-medium">{verification?.confidence_score || 0}%</span>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-blue-200 text-xs text-blue-600">
            Este certificado comprova a autenticidade e integridade da assinatura digital conforme os padrões de segurança do sistema SSESMT.
          </div>
        </div>
      )}
    </div>
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Detalhes da Assinatura Digital</h2>
            <p className="text-sm text-gray-500">ID: {signatureId}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'overview', label: 'Visão Geral', icon: Eye },
              { id: 'location', label: 'Localização', icon: MapPin },
              { id: 'timeline', label: 'Linha do Tempo', icon: Clock },
              { id: 'integrity', label: 'Integridade', icon: Shield },
              { id: 'certificate', label: 'Certificado', icon: Download }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon className="w-4 h-4 mr-2" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Carregando dados...</span>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <AlertTriangle className="w-12 h-12 mx-auto text-red-500 mb-4" />
              <p className="text-red-600">{error}</p>
              <button
                onClick={loadSignatureData}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Tentar Novamente
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && renderOverviewTab()}
              {activeTab === 'location' && renderLocationTab()}
              {activeTab === 'timeline' && renderTimelineTab()}
              {activeTab === 'integrity' && renderIntegrityTab()}
              {activeTab === 'certificate' && renderCertificateTab()}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignatureDetailsModal;
