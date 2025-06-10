import React, { useState } from 'react';
import { Shield, MapPin, Clock, Eye, CheckCircle, AlertTriangle } from 'lucide-react';
import SignatureDetailsModal from './SignatureDetailsModal';

const SignatureDisplay = ({ 
  signature, 
  deliveryId, 
  isAdvanced = false,
  className = '' 
}) => {
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [advancedSignatureId, setAdvancedSignatureId] = useState(null);

  // Se não há assinatura, mostrar status de aguardando confirmação
  if (!signature) {
    return (
      <div className={`text-center text-orange-600 ${className}`}>
        <div className="flex items-center justify-center space-x-1">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm">Aguardando confirmação</span>
        </div>
      </div>
    );
  }

  // Se é um código de verificação (formato CONF-XXX-YYYYMMDDHHMMSS-XXXX)
  if (signature.startsWith('CONF-')) {
    return (
      <div className={`text-center ${className}`}>
        <div className="flex items-center justify-center space-x-1 text-green-600">
          <CheckCircle className="h-4 w-4" />
          <span className="text-sm font-mono">{signature}</span>
        </div>
        <div className="text-xs text-gray-500 mt-1">Confirmação Digital</div>
      </div>
    );
  }

  // Função para verificar se existe assinatura avançada
  const checkAdvancedSignature = async () => {
    try {
      // Aqui você faria uma chamada para verificar se existe assinatura avançada
      // Por enquanto, vamos simular baseado no deliveryId
      if (deliveryId && isAdvanced) {
        setAdvancedSignatureId(`enhanced_${deliveryId}`);
        setShowDetailsModal(true);
      }
    } catch (error) {
      console.error('Erro ao verificar assinatura avançada:', error);
    }
  };

  // Renderizar assinatura tradicional
  const renderTraditionalSignature = () => (
    <div className={`relative ${className}`}>
      <img
        src={signature}
        alt="Assinatura do Colaborador"
        className="h-20 w-auto object-contain mx-auto rotate-90"
      />

      {/* Indicador de assinatura tradicional */}
      <div className="absolute top-0 right-0 bg-gray-100 rounded-full p-1" title="Assinatura tradicional">
        <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
      </div>
    </div>
  );

  // Renderizar assinatura avançada
  const renderAdvancedSignature = () => (
    <div className={`relative ${className}`}>
      <img
        src={signature}
        alt="Assinatura Digital Avançada"
        className="h-20 w-auto object-contain mx-auto rotate-90"
      />
      
      {/* Overlay com indicadores de recursos avançados */}
      <div className="absolute inset-0 bg-gradient-to-t from-blue-900/20 to-transparent rounded"></div>
      
      {/* Indicadores de recursos */}
      <div className="absolute top-1 left-1 flex flex-col space-y-1">
        {/* Indicador principal de assinatura avançada */}
        <div className="bg-blue-600 rounded-full p-1" title="Assinatura Digital Avançada">
          <Shield className="w-3 h-3 text-white" />
        </div>
        
        {/* Indicador de timestamp */}
        <div className="bg-green-600 rounded-full p-1" title="Timestamp verificado">
          <Clock className="w-3 h-3 text-white" />
        </div>
        
        {/* Indicador de geolocalização (se disponível) */}
        <div className="bg-purple-600 rounded-full p-1" title="Geolocalização capturada">
          <MapPin className="w-3 h-3 text-white" />
        </div>
      </div>
      
      {/* Status de verificação */}
      <div className="absolute top-1 right-1">
        <div className="bg-green-600 rounded-full p-1" title="Assinatura verificada">
          <CheckCircle className="w-3 h-3 text-white" />
        </div>
      </div>
      
      {/* Botão para ver detalhes */}
      <div className="absolute bottom-1 right-1">
        <button
          onClick={checkAdvancedSignature}
          className="bg-blue-600 hover:bg-blue-700 rounded-full p-1 transition-colors"
          title="Ver detalhes da assinatura avançada"
        >
          <Eye className="w-3 h-3 text-white" />
        </button>
      </div>
      
      {/* Badge de assinatura avançada (sem score) */}
      <div className="absolute bottom-1 left-1 bg-blue-600 text-white text-xs px-1 py-0.5 rounded" title="Assinatura Digital Avançada">
        ADV
      </div>
    </div>
  );

  return (
    <>
      {isAdvanced ? renderAdvancedSignature() : renderTraditionalSignature()}
      
      {/* Modal de detalhes da assinatura avançada */}
      <SignatureDetailsModal
        signatureId={advancedSignatureId}
        isOpen={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setAdvancedSignatureId(null);
        }}
      />
    </>
  );
};

// Componente específico para a tabela de histórico de EPI
export const EpiSignatureCell = ({
  item,
  className = "border border-black px-2 py-1 text-center align-middle"
}) => {
  // Verificar se é uma assinatura avançada
  // Por enquanto, vamos usar apenas a assinatura tradicional até que o backend seja atualizado
  const isAdvanced = false; // Temporariamente desabilitado

  // Se não há assinatura, mostrar status de aguardando confirmação
  if (!item.signature) {
    return (
      <td className={className}>
        <div className="text-center text-orange-600">
          <div className="flex items-center justify-center space-x-1">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-sm">Aguardando confirmação</span>
          </div>
        </div>
      </td>
    );
  }

  // Se é um código de verificação (formato CONF-XXX-YYYYMMDDHHMMSS-XXXX)
  if (item.signature.startsWith('CONF-')) {
    return (
      <td className={className}>
        <div className="text-center">
          <div className="flex items-center justify-center space-x-1 text-green-600">
            <CheckCircle className="h-4 w-4" />
            <span className="text-sm font-mono">{item.signature}</span>
          </div>
          <div className="text-xs text-gray-500 mt-1">Confirmação Digital</div>
        </div>
      </td>
    );
  }

  return (
    <td className={className}>
      {/* Renderizar diretamente como assinatura tradicional com rotação correta */}
      <div className="relative min-h-[80px] flex items-center justify-center">
        <img
          src={item.signature}
          alt="Assinatura do Colaborador"
          className="h-20 w-auto object-contain mx-auto rotate-90"
        />

        {/* Indicador discreto se for avançada (futuro) */}
        {isAdvanced && (
          <div className="absolute top-1 right-1 bg-blue-600 rounded-full p-1" title="Assinatura Digital Avançada">
            <Shield className="w-3 h-3 text-white" />
          </div>
        )}
      </div>
    </td>
  );
};

// Componente para exibir lista de assinaturas com filtros
export const SignatureListWithFilter = ({ signatures = [], className = '' }) => {
  const [filter, setFilter] = useState('all'); // all, traditional, advanced

  const filteredSignatures = signatures.filter(sig => {
    if (filter === 'traditional') return !sig.isAdvanced;
    if (filter === 'advanced') return sig.isAdvanced;
    return true;
  });

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Filtros */}
      <div className="flex items-center space-x-4">
        <span className="text-sm font-medium text-gray-700">Filtrar por tipo:</span>
        <div className="flex space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 text-xs rounded ${
              filter === 'all' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Todas ({signatures.length})
          </button>
          <button
            onClick={() => setFilter('advanced')}
            className={`px-3 py-1 text-xs rounded flex items-center ${
              filter === 'advanced' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <Shield className="w-3 h-3 mr-1" />
            Avançadas ({signatures.filter(s => s.isAdvanced).length})
          </button>
          <button
            onClick={() => setFilter('traditional')}
            className={`px-3 py-1 text-xs rounded ${
              filter === 'traditional' 
                ? 'bg-gray-600 text-white' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Tradicionais ({signatures.filter(s => !s.isAdvanced).length})
          </button>
        </div>
      </div>

      {/* Lista de assinaturas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSignatures.map((sig, index) => (
          <div key={index} className="border rounded-lg p-4 bg-white shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-900">
                {sig.employeeName}
              </span>
              <span className="text-xs text-gray-500">
                {sig.date}
              </span>
            </div>
            
            <SignatureDisplay
              signature={sig.signature}
              deliveryId={sig.deliveryId}
              isAdvanced={sig.isAdvanced}
              className="h-16"
            />
            
            <div className="mt-2 text-xs text-gray-600">
              {sig.documentType} - {sig.equipmentDescription}
            </div>
          </div>
        ))}
      </div>

      {filteredSignatures.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>Nenhuma assinatura encontrada para o filtro selecionado</p>
        </div>
      )}
    </div>
  );
};

export default SignatureDisplay;
