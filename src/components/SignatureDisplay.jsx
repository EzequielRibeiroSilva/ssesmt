import React, { useState } from 'react';
import { Shield, MapPin, Clock, Eye, CheckCircle, AlertTriangle } from 'lucide-react';


const SignatureDisplay = ({
  signature,
  className = ''
}) => {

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



  // Se chegou até aqui, é uma assinatura legada (imagem)
  // Manter apenas para compatibilidade com dados antigos
  return (
    <div className={`relative ${className}`}>
      <img
        src={signature}
        alt="Assinatura Legada"
        className="h-20 w-auto object-contain mx-auto rotate-90"
      />
      <div className="absolute top-0 right-0 bg-gray-100 rounded-full p-1" title="Assinatura legada">
        <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
      </div>
    </div>
  );
};

// Componente específico para a tabela de histórico de EPI
export const EpiSignatureCell = ({
  item,
  className = "border border-black px-2 py-1 text-center align-middle"
}) => {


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

  // Se chegou até aqui, é uma assinatura legada (imagem)
  return (
    <td className={className}>
      <div className="relative min-h-[80px] flex items-center justify-center">
        <img
          src={item.signature}
          alt="Assinatura Legada"
          className="h-20 w-auto object-contain mx-auto rotate-90"
        />
        <div className="absolute top-1 right-1 bg-gray-100 rounded-full p-1" title="Assinatura legada">
          <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
        </div>
      </div>
    </td>
  );
};



export default SignatureDisplay;
