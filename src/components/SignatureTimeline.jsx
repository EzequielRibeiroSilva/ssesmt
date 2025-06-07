import React from 'react';
import { 
  Clock, 
  MapPin, 
  Smartphone, 
  Shield, 
  CheckCircle, 
  AlertTriangle,
  Eye,
  Download
} from 'lucide-react';

const SignatureTimeline = ({ 
  signature, 
  verification = null,
  className = '' 
}) => {
  // Gerar eventos da timeline baseado nos dados da assinatura
  const generateTimelineEvents = () => {
    const events = [];

    if (!signature) return events;

    // Detectar se é assinatura legada
    const isLegacy = signature?.isLegacy || !signature?.timestampData;
    const baseTime = new Date(signature.timestamp || signature.createdAt);

    // 1. Início do processo
    events.push({
      id: 'start',
      timestamp: baseTime,
      title: isLegacy ? 'Entrega de EPI Registrada' : 'Processo de Assinatura Iniciado',
      description: isLegacy
        ? 'Entrega de EPI registrada no sistema legado'
        : 'Usuário iniciou o processo de assinatura digital',
      icon: Clock,
      status: 'completed',
      details: {
        user: signature.user?.email || 'Sistema Legado',
        employee: signature.employee?.name,
        type: signature.signatureType || 'delivery',
        system: isLegacy ? 'Sistema Legado' : 'Sistema Avançado'
      }
    });

    // 2. Coleta de timestamp
    if (!isLegacy && signature.timestampData) {
      const timestampTime = new Date(signature.timestampData.utc);
      events.push({
        id: 'timestamp',
        timestamp: timestampTime,
        title: 'Timestamp Seguro Gerado',
        description: signature.timestampData.system_fallback
          ? 'Timestamp gerado com hora do sistema (NTP indisponível)'
          : 'Timestamp sincronizado com servidor NTP oficial',
        icon: Clock,
        status: signature.timestampData.system_fallback ? 'warning' : 'completed',
        details: {
          ntp_server: signature.timestampData.ntp_server,
          timezone: signature.timestampData.timezone,
          precision: signature.timestampData.precision,
          hash: signature.timestampData.hash?.substring(0, 16) + '...'
        }
      });
    } else if (isLegacy) {
      // Para assinaturas legadas, mostrar timestamp básico
      const timestampTime = new Date(baseTime.getTime() + 1000);
      events.push({
        id: 'timestamp',
        timestamp: timestampTime,
        title: 'Timestamp Básico',
        description: 'Timestamp baseado na data de criação da entrega',
        icon: Clock,
        status: 'warning',
        details: {
          source: 'Data de criação',
          timezone: 'America/Sao_Paulo',
          precision: 'Segundos',
          note: 'Sistema legado - precisão limitada'
        }
      });
    }

    // 3. Coleta de geolocalização
    if (!isLegacy && signature.geolocationData) {
      const geoTime = new Date(signature.geolocationData.timestamp || signature.createdAt);
      const quality = signature.geolocationData.quality || 'unknown';
      const withinArea = signature.geolocationData.validation?.within_work_area;

      events.push({
        id: 'geolocation',
        timestamp: geoTime,
        title: 'Geolocalização Capturada',
        description: `Localização obtida com ${quality} qualidade`,
        icon: MapPin,
        status: quality === 'excellent' || quality === 'good' ? 'completed' : 'warning',
        details: {
          coordinates: `${signature.geolocationData.coordinates?.latitude?.toFixed(6)}, ${signature.geolocationData.coordinates?.longitude?.toFixed(6)}`,
          accuracy: `±${signature.geolocationData.coordinates?.accuracy}m`,
          within_work_area: withinArea,
          quality: quality
        }
      });
    } else if (isLegacy) {
      // Para assinaturas legadas, mostrar que geolocalização não estava disponível
      const geoTime = new Date(baseTime.getTime() + 2000);
      events.push({
        id: 'geolocation',
        timestamp: geoTime,
        title: 'Geolocalização Não Disponível',
        description: 'Sistema legado não capturava dados de localização',
        icon: MapPin,
        status: 'warning',
        details: {
          status: 'Não capturada',
          reason: 'Funcionalidade não disponível no sistema legado',
          note: 'Geolocalização foi implementada apenas no sistema avançado'
        }
      });
    }

    // 4. Coleta de metadados do dispositivo
    if (!isLegacy && signature.contextMetadata) {
      const deviceTime = new Date(signature.contextMetadata.collection?.timestamp || signature.createdAt);
      events.push({
        id: 'device',
        timestamp: deviceTime,
        title: 'Metadados do Dispositivo Coletados',
        description: 'Fingerprint e informações do dispositivo capturadas',
        icon: Smartphone,
        status: 'completed',
        details: {
          browser: `${signature.contextMetadata.device?.browser?.name} ${signature.contextMetadata.device?.browser?.version}`,
          platform: signature.contextMetadata.device?.platform,
          fingerprint: signature.contextMetadata.device?.fingerprint?.substring(0, 16) + '...',
          ip_address: signature.contextMetadata.network?.ip_address
        }
      });
    } else if (isLegacy) {
      // Para assinaturas legadas, mostrar metadados básicos
      const deviceTime = new Date(baseTime.getTime() + 3000);
      events.push({
        id: 'device',
        timestamp: deviceTime,
        title: 'Metadados Básicos',
        description: 'Informações limitadas do sistema legado',
        icon: Smartphone,
        status: 'warning',
        details: {
          system: 'Sistema Legado',
          fingerprint: signature.deviceFingerprint?.substring(0, 16) + '...' || 'Não disponível',
          note: 'Metadados avançados não eram coletados',
          platform: 'Web Browser (genérico)'
        }
      });
    }

    // 5. Assinatura realizada
    const signatureTime = new Date(baseTime.getTime() + (isLegacy ? 4000 : 5000));
    events.push({
      id: 'signature',
      timestamp: signatureTime,
      title: isLegacy ? 'Entrega Confirmada' : 'Assinatura Digital Realizada',
      description: isLegacy
        ? 'Entrega de EPI confirmada e registrada'
        : 'Assinatura capturada e processada com sucesso',
      icon: Shield,
      status: 'completed',
      details: {
        confidence_score: signature.confidenceScore || (isLegacy ? 'Sistema Legado' : 'N/A'),
        signature_type: signature.signatureType || 'delivery',
        image_size: signature.signatureImage ? `${Math.round(signature.signatureImage.length / 1024)}KB` : 'N/A',
        system: isLegacy ? 'Sistema Legado' : 'Sistema Avançado'
      }
    });

    // 6. Verificação de integridade
    if (signature.integrityData) {
      const integrityTime = new Date(signature.createdAt);
      integrityTime.setSeconds(integrityTime.getSeconds() + 10);
      events.push({
        id: 'integrity',
        timestamp: integrityTime,
        title: 'Verificação de Integridade',
        description: 'Hashes de integridade calculados e armazenados',
        icon: Shield,
        status: 'completed',
        details: {
          document_hash: signature.integrityData.document_hash?.substring(0, 16) + '...',
          signature_hash: signature.integrityData.signature_hash?.substring(0, 16) + '...',
          combined_hash: signature.integrityData.combined_hash?.substring(0, 16) + '...',
          algorithm: signature.integrityData.hash_algorithm
        }
      });
    }

    // 7. Verificações posteriores
    if (verification && verification.verification_timestamp) {
      const verificationTime = new Date(verification.verification_timestamp);
      events.push({
        id: 'verification',
        timestamp: verificationTime,
        title: 'Verificação de Integridade Executada',
        description: `Status: ${verification.overall_status}`,
        icon: Eye,
        status: verification.overall_status === 'verified' ? 'completed' : 'error',
        details: {
          overall_status: verification.overall_status,
          confidence_score: verification.confidence_score,
          issues_count: verification.issues?.length || 0,
          verification_count: signature.verificationCount
        }
      });
    }

    // Ordenar eventos por timestamp
    return events.sort((a, b) => a.timestamp - b.timestamp);
  };

  const events = generateTimelineEvents();

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-100 border-green-200';
      case 'warning': return 'text-amber-600 bg-amber-100 border-amber-200';
      case 'error': return 'text-red-600 bg-red-100 border-red-200';
      default: return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return CheckCircle;
      case 'warning': return AlertTriangle;
      case 'error': return AlertTriangle;
      default: return Clock;
    }
  };

  const formatTime = (timestamp) => {
    return timestamp.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3
    });
  };

  const formatDate = (timestamp) => {
    return timestamp.toLocaleDateString('pt-BR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  if (events.length === 0) {
    return (
      <div className={`text-center py-8 text-gray-500 ${className}`}>
        <Clock className="w-8 h-8 mx-auto mb-2" />
        <p>Nenhum evento disponível</p>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Timeline de Eventos</h3>
      
      <div className="relative">
        {/* Linha vertical */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200"></div>
        
        {events.map((event, index) => {
          const Icon = event.icon;
          const StatusIcon = getStatusIcon(event.status);
          
          return (
            <div key={event.id} className="relative flex items-start space-x-4 pb-6">
              {/* Ícone do evento */}
              <div className={`relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-2 ${getStatusColor(event.status)}`}>
                <Icon className="w-5 h-5" />
                <div className="absolute -top-1 -right-1">
                  <StatusIcon className="w-4 h-4" />
                </div>
              </div>
              
              {/* Conteúdo do evento */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-gray-900">{event.title}</h4>
                  <div className="text-xs text-gray-500">
                    {formatTime(event.timestamp)}
                  </div>
                </div>
                
                <p className="text-sm text-gray-600 mt-1">{event.description}</p>
                
                {/* Detalhes do evento */}
                {event.details && (
                  <div className="mt-2 bg-gray-50 rounded p-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1 text-xs">
                      {Object.entries(event.details).map(([key, value]) => (
                        <div key={key} className="flex">
                          <span className="text-gray-500 capitalize w-20 flex-shrink-0">
                            {key.replace(/_/g, ' ')}:
                          </span>
                          <span className="text-gray-700 font-mono truncate">
                            {typeof value === 'boolean' ? (value ? 'Sim' : 'Não') : value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Resumo */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-medium text-blue-900">Resumo do Processo</h4>
            <p className="text-sm text-blue-700">
              Processo concluído em {events.length} etapas
            </p>
          </div>
          <div className="text-right">
            <div className="text-sm text-blue-600">Duração total</div>
            <div className="font-medium text-blue-900">
              {events.length > 1 
                ? `${Math.round((events[events.length - 1].timestamp - events[0].timestamp) / 1000)}s`
                : '< 1s'
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignatureTimeline;
