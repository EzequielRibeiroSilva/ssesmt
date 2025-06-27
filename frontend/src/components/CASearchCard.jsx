import React, { useState } from 'react';
import { toast } from 'sonner';

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import { Search, CheckCircle, XCircle, AlertCircle, AlertTriangle, HelpCircle, Calendar, Building, FileText, Shield } from "lucide-react";

// Services
import caepiService from '../services/caepi.service';

const CASearchCard = () => {
  const [searchCA, setSearchCA] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSearch = async () => {
    if (!searchCA.trim()) {
      toast.error('Digite um número de C.A. para pesquisar');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await caepiService.searchCertificate(searchCA.trim());

      if (response.success) {
        setResult(response.data);
        setIsModalOpen(true);
        toast.success('Certificado encontrado!');
      } else {
        setError(response.message);
        setIsModalOpen(true);
        toast.error(response.message);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Erro ao buscar certificado';
      setError(errorMessage);
      setIsModalOpen(true);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSearchCA('');
    setResult(null);
    setError(null);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const getStatusIcon = (validation) => {
    const iconProps = { className: "h-5 w-5" };
    
    switch (validation?.status) {
      case 'VALID':
        return <CheckCircle {...iconProps} className="h-5 w-5 text-green-600" />;
      case 'EXPIRED':
        return <XCircle {...iconProps} className="h-5 w-5 text-red-600" />;
      case 'INACTIVE':
        return <AlertCircle {...iconProps} className="h-5 w-5 text-orange-600" />;
      case 'NOT_FOUND':
        return <Search {...iconProps} className="h-5 w-5 text-gray-600" />;
      case 'ERROR':
        return <AlertTriangle {...iconProps} className="h-5 w-5 text-red-600" />;
      default:
        return <HelpCircle {...iconProps} className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusBadge = (validation) => {
    if (!validation) return null;

    const variants = {
      'VALID': 'default',
      'EXPIRED': 'destructive',
      'INACTIVE': 'secondary',
      'NOT_FOUND': 'outline',
      'ERROR': 'destructive'
    };

    const texts = {
      'VALID': 'Válido',
      'EXPIRED': 'Vencido',
      'INACTIVE': 'Inativo',
      'NOT_FOUND': 'Não encontrado',
      'ERROR': 'Erro'
    };

    return (
      <Badge variant={variants[validation.status] || 'outline'}>
        {texts[validation.status] || 'Desconhecido'}
      </Badge>
    );
  };

  return (
    <>
      {/* Área de Pesquisa Simplificada - Design Minimalista */}
      <div className="w-full bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-6 border border-green-100">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Validação de Certificado de Aprovação (C.A.)
              </h2>
              <p className="text-sm text-muted-foreground">
                Consulte a validade de qualquer C.A. na base oficial do Ministério do Trabalho
              </p>
            </div>
          </div>

          {/* Campo de busca */}
          <div className="flex space-x-2 max-w-md">
            <Input
              type="text"
              placeholder="Digite o número do C.A. (ex: 12345)"
              value={searchCA}
              onChange={(e) => setSearchCA(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading}
              className="font-mono"
            />
            <Button
              onClick={handleSearch}
              disabled={loading || !searchCA.trim()}
              className="px-6"
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Buscando...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Search className="h-4 w-4" />
                  <span>Buscar</span>
                </div>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Modal para Resultados */}
      <Dialog open={isModalOpen} onOpenChange={handleCloseModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Shield className="h-5 w-5 text-primary" />
              <span>Informações da consulta de C.A.</span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Error message */}
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Result */}
            {result && (
              <div className="space-y-4">
                {/* Header with status */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(result.validation)}
                    <div>
                      <h3 className="font-semibold text-lg">C.A. {result.certificate.numero_ca}</h3>
                      <p className="text-sm text-muted-foreground">
                        {result.validation.message}
                      </p>
                    </div>
                  </div>
                  {getStatusBadge(result.validation)}
                </div>

                {/* Certificate details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start space-x-2">
                      <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Descrição</p>
                        <p className="text-sm text-muted-foreground">
                          {result.certificate.descricao || 'Não informado'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-2">
                      <Building className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Fabricante</p>
                        <p className="text-sm text-muted-foreground">
                          {result.certificate.fabricante || 'Não informado'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-start space-x-2">
                      <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Validade</p>
                        <p className="text-sm text-muted-foreground">
                          {result.certificate?.validade ?
                            caepiService.formatValidityDate(result.certificate.validade) :
                            'Não informado'
                          }
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-2">
                      <Shield className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Norma Técnica</p>
                        <p className="text-sm text-muted-foreground">
                          {result.certificate.norma || 'Não informado'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Warning for near expiry */}
                {result.certificate && caepiService.isNearExpiry(result.certificate) && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      ⚠️ Este certificado vence em {caepiService.getDaysUntilExpiry(result.certificate)} dias.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Data source info */}
                <div className="pt-3 border-t border-border/50">
                  <p className="text-xs text-muted-foreground">
                    Dados obtidos da base oficial do Ministério do Trabalho e Emprego (MTE)
                    {result.certificate?.data_atualizacao && (
                      <>
                        <br />
                        Última atualização: {caepiService.formatValidityDate(result.certificate.data_atualizacao)}
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CASearchCard;
