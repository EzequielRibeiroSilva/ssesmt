import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  CheckCircle,
  Clock,
  AlertTriangle,
  User,
  Calendar,
  MapPin,
  ExternalLink,
  Download,
  Copy,
  Shield,
  Monitor
} from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import api from '@/services/api';
import LocationDisplay from './LocationDisplay';

const CodeSearch = () => {
  const [searchCode, setSearchCode] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const { toast } = useToast();

  const handleSearchByCode = async () => {
    if (!searchCode.trim()) {
      setError('Digite um código de confirmação');
      return;
    }

    if (!searchCode.startsWith('CONF-')) {
      setError('Código deve começar com CONF-');
      return;
    }

    setSearching(true);
    setError('');
    setSearchResult(null);

    try {
      const response = await api.get(`/confirmations/search/${searchCode.trim()}`);
      
      if (response.data.success) {
        setSearchResult(response.data.data);
        console.log('🔍 Resultado da busca:', response.data.data);
      } else {
        setError('Confirmação não encontrada');
      }
    } catch (error) {
      console.error('❌ Erro na busca:', error);
      if (error.response?.status === 404) {
        setError('Código de confirmação não encontrado');
      } else {
        setError('Erro ao buscar confirmação. Tente novamente.');
      }
    } finally {
      setSearching(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { label: 'Pendente', variant: 'secondary', icon: Clock },
      confirmed: { label: 'Confirmado', variant: 'default', icon: CheckCircle },
      expired: { label: 'Expirado', variant: 'destructive', icon: AlertTriangle },
      failed: { label: 'Falhou', variant: 'destructive', icon: AlertTriangle }
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getTypeBadge = (type) => {
    const typeConfig = {
      EPI: { label: 'EPI', className: 'bg-blue-100 text-blue-800' },
      TRAINING: { label: 'Treinamento', className: 'bg-green-100 text-green-800' },
      FICHA: { label: 'Ficha', className: 'bg-purple-100 text-purple-800' },
      ALERT: { label: 'Alerta', className: 'bg-orange-100 text-orange-800' },
      AUDIT: { label: 'Auditoria', className: 'bg-gray-100 text-gray-800' }
    };

    const config = typeConfig[type] || typeConfig.EPI;

    return (
      <Badge className={config.className}>
        {config.label}
      </Badge>
    );
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Código copiado para a área de transferência",
    });
  };

  const handleDownloadCard = async () => {
    if (!searchResult?.verificationCode) {
      toast({
        title: "Erro",
        description: "Código de confirmação não encontrado",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log(`📄 Iniciando download do card para código: ${searchResult.verificationCode}`);

      // Fazer requisição para o endpoint de download
      const response = await api.get(`/confirmations/download-card/${searchResult.verificationCode}`, {
        responseType: 'blob',
        timeout: 30000,
      });

      // Verificar se a resposta é válida
      if (!response.data || response.data.size === 0) {
        throw new Error('Arquivo vazio recebido do servidor');
      }

      // Criar URL para download
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `card_confirmacao_${searchResult.verificationCode}_${Date.now()}.pdf`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      toast({
        title: "Download concluído",
        description: "O card de confirmação foi baixado com sucesso",
      });

      console.log('✅ Download do card concluído com sucesso');

    } catch (error) {
      console.error('❌ Erro ao baixar card:', error);
      toast({
        title: "Erro no download",
        description: "Não foi possível baixar o card de confirmação",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Search className="h-5 w-5" />
          Buscar por Código de Confirmação
        </CardTitle>
        <CardDescription className="text-muted-foreground">
          Digite o código de confirmação (ex: CONF-EPI-20250617151309-10F8) para consultar detalhes específicos
        </CardDescription>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 max-w-md">
            <Input
              placeholder="CONF-EPI-20250617151309-10F8"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
              onKeyPress={(e) => e.key === 'Enter' && handleSearchByCode()}
            />
          </div>
          <Button 
            onClick={handleSearchByCode} 
            disabled={searching}
            className="w-full sm:w-auto font-medium"
          >
            {searching ? (
              <>
                <Search className="mr-2 h-4 w-4 animate-spin" />
                Buscando...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Buscar
              </>
            )}
          </Button>
          <Button 
            onClick={() => {
              setSearchCode('');
              setSearchResult(null);
              setError('');
            }}
            variant="outline"
            className="w-full sm:w-auto font-medium"
          >
            Limpar
          </Button>
        </div>

        {error && (
          <Alert className="mb-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {searching && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="space-y-4">
                <Skeleton className="h-6 w-[200px]" />
                <Skeleton className="h-4 w-[300px]" />
                <Skeleton className="h-4 w-[250px]" />
                <Skeleton className="h-20 w-full" />
              </div>
            </CardContent>
          </Card>
        )}

        {searchResult && (
          <Card className="border border-primary/20 bg-primary/5">
            <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">
                        {searchResult.employee?.name || 'Nome não disponível'}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Matrícula: {searchResult.employee?.matricula || 'N/A'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 ml-11">
                    {getTypeBadge(searchResult.type)}
                    {getStatusBadge(searchResult.status)}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadCard}
                    className="font-medium"
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-0 space-y-6">
              {/* Informações Básicas */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Criado: {formatDate(searchResult.createdAt)}</span>
                </div>
                {searchResult.expiresAt && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Expira: {formatDate(searchResult.expiresAt)}</span>
                  </div>
                )}
                {searchResult.confirmedAt && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-3 w-3 text-primary" />
                    <span className="font-medium text-primary">Confirmado: {formatDate(searchResult.confirmedAt)}</span>
                  </div>
                )}
              </div>

              {/* Detalhes do EPI/Treinamento */}
              {searchResult.equipment && (
                <div className="space-y-2">
                  <div className="text-sm bg-background/50 p-3 rounded-lg">
                    <span className="font-medium text-muted-foreground">Detalhes: </span>
                    <span className="text-foreground">{searchResult.equipment.description}</span>
                    {searchResult.equipment.ca && (
                      <>
                        <span className="text-muted-foreground"> | C.A.: </span>
                        <span className="text-foreground">{searchResult.equipment.ca}</span>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Dados de Auditoria */}
              <div className="space-y-4">
                <h4 className="font-medium text-foreground">Dados de Auditoria</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  {searchResult.confirmationData?.device && (
                    <div className="flex items-center gap-2">
                      <Monitor className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Dispositivo: </span>
                      <span className="text-foreground">{searchResult.confirmationData.device}</span>
                    </div>
                  )}
                  
                  {searchResult.ipAddress && (
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">IP do Dispositivo: </span>
                      <span className="text-foreground">{searchResult.ipAddress}</span>
                    </div>
                  )}
                </div>

                {/* Localização */}
                <LocationDisplay 
                  coordinates={searchResult.coordinates}
                  geocodedAddress={searchResult.geocodedAddress}
                  geocodingStatus={searchResult.geocodingStatus}
                  mapsUrl={searchResult.mapsUrl}
                />

                {searchResult.confirmationData?.timestamp && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Timestamp: </span>
                    <span className="text-foreground font-mono">
                      {formatDate(searchResult.confirmationData.timestamp)}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
};

export default CodeSearch;
