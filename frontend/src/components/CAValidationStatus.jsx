import React from 'react';

// ShadCN UI Components
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Icons
import { CheckCircle, XCircle, AlertCircle, AlertTriangle, HelpCircle, Clock } from "lucide-react";

// Services
import caepiService from '../services/caepi.service';

const CAValidationStatus = ({ 
  validation, 
  certificate, 
  size = 'sm', 
  showText = true, 
  showTooltip = true 
}) => {
  if (!validation) {
    return showText ? (
      <Badge variant="outline" className="text-xs">
        Não validado
      </Badge>
    ) : (
      <HelpCircle className="h-4 w-4 text-gray-400" />
    );
  }

  const getStatusConfig = () => {
    switch (validation.status) {
      case 'VALID':
        return {
          icon: CheckCircle,
          color: 'text-green-600',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          variant: 'default',
          text: 'Válido',
          description: 'Certificado válido e ativo'
        };
      case 'EXPIRED':
        return {
          icon: XCircle,
          color: 'text-red-600',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          variant: 'destructive',
          text: 'Vencido',
          description: 'Certificado vencido'
        };
      case 'INACTIVE':
        return {
          icon: AlertCircle,
          color: 'text-orange-600',
          bgColor: 'bg-orange-50',
          borderColor: 'border-orange-200',
          variant: 'secondary',
          text: 'Inativo',
          description: 'Certificado inativo'
        };
      case 'NOT_FOUND':
        return {
          icon: HelpCircle,
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          variant: 'outline',
          text: 'Não encontrado',
          description: 'Certificado não encontrado na base oficial'
        };
      case 'ERROR':
        return {
          icon: AlertTriangle,
          color: 'text-red-600',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          variant: 'destructive',
          text: 'Erro',
          description: 'Erro na validação'
        };
      default:
        return {
          icon: HelpCircle,
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          variant: 'outline',
          text: 'Desconhecido',
          description: 'Status desconhecido'
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  // Verificar se está próximo do vencimento
  const isNearExpiry = certificate && caepiService.isNearExpiry(certificate);
  const daysUntilExpiry = certificate ? caepiService.getDaysUntilExpiry(certificate) : null;

  const getTooltipContent = () => {
    let content = `${config.description}\n${validation.message}`;
    
    if (certificate) {
      content += `\n\nDetalhes do Certificado:`;
      content += `\nC.A.: ${certificate.numero_ca}`;
      if (certificate.descricao) content += `\nDescrição: ${certificate.descricao}`;
      if (certificate.fabricante) content += `\nFabricante: ${certificate.fabricante}`;
      if (certificate.validade) content += `\nValidade: ${caepiService.formatValidityDate(certificate.validade)}`;
      if (certificate.norma) content += `\nNorma: ${certificate.norma}`;
      
      if (isNearExpiry && daysUntilExpiry > 0) {
        content += `\n\n⚠️ Vence em ${daysUntilExpiry} dias`;
      }
    }
    
    return content;
  };

  const StatusComponent = () => {
    if (showText) {
      return (
        <div className="flex items-center space-x-1">
          <Icon className={`h-3 w-3 ${config.color}`} />
          <Badge 
            variant={config.variant} 
            className={`text-xs ${isNearExpiry ? 'animate-pulse' : ''}`}
          >
            {config.text}
            {isNearExpiry && validation.status === 'VALID' && (
              <Clock className="h-3 w-3 ml-1" />
            )}
          </Badge>
        </div>
      );
    } else {
      const iconSize = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3 w-3';
      return (
        <Icon 
          className={`${iconSize} ${config.color} ${isNearExpiry ? 'animate-pulse' : ''}`} 
        />
      );
    }
  };

  if (showTooltip) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="cursor-help">
              <StatusComponent />
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <div className="whitespace-pre-line text-sm">
              {getTooltipContent()}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return <StatusComponent />;
};

export default CAValidationStatus;
