import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Mail,
  Clock,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  BarChart3,
  Shield,
  User,
  Calendar,
  ExternalLink,
  Eye
} from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
import api from '@/services/api';

const DigitalConfirmations = () => {
  const [confirmations, setConfirmations] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [resendingId, setResendingId] = useState(null);
  const [searchCode, setSearchCode] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchingCode, setSearchingCode] = useState(false);

  const { toast } = useToast();
  const { selectedUnit } = useUnit();

  // Carregar confirmações
  const loadConfirmations = async () => {
    try {
      setLoading(true);
      const params = {};

      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      if (typeFilter) {
        params.type = typeFilter;
      }

      if (statusFilter) {
        params.status = statusFilter;
      }

      const response = await api.get('/confirmations', { params });
      setConfirmations(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar confirmações:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar confirmações",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Carregar estatísticas
  const loadStats = async () => {
    try {
      const params = {};
      
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      const response = await api.get('/confirmations/stats', { params });
      setStats(response.data.data || {});
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  // Reenviar confirmação
  const handleResend = async (confirmationId) => {
    try {
      setResendingId(confirmationId);

      const response = await api.post(`/confirmations/${confirmationId}/resend`);

      if (response.data.success) {
        toast({
          title: "Email reenviado!",
          description: "Email de confirmação foi reenviado com sucesso",
        });
      }
    } catch (error) {
      console.error('Erro ao reenviar confirmação:', error);
      toast({
        title: "Erro",
        description: "Erro ao reenviar email de confirmação",
        variant: "destructive",
      });
    } finally {
      setResendingId(null);
    }
  };

  // Buscar confirmação por código
  const handleSearchByCode = async () => {
    if (!searchCode.trim()) {
      toast({
        title: "Código obrigatório",
        description: "Digite um código de confirmação para buscar",
        variant: "destructive",
      });
      return;
    }

    if (!searchCode.startsWith('CONF-')) {
      toast({
        title: "Código inválido",
        description: "O código deve começar com 'CONF-'",
        variant: "destructive",
      });
      return;
    }

    try {
      setSearchingCode(true);
      setSearchResult(null);

      const response = await api.get(`/confirmations/search/${searchCode}`);

      if (response.data.success) {
        setSearchResult(response.data.data);
        toast({
          title: "Confirmação encontrada!",
          description: "Detalhes da confirmação carregados com sucesso",
        });
      }
    } catch (error) {
      console.error('Erro ao buscar confirmação:', error);
      if (error.response?.status === 404) {
        toast({
          title: "Confirmação não encontrada",
          description: "Nenhuma confirmação foi encontrada com este código",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erro",
          description: "Erro ao buscar confirmação por código",
          variant: "destructive",
        });
      }
      setSearchResult(null);
    } finally {
      setSearchingCode(false);
    }
  };

  // Limpar busca por código
  const clearCodeSearch = () => {
    setSearchCode('');
    setSearchResult(null);
  };

  // Filtrar confirmações
  const filteredConfirmations = confirmations.filter(confirmation => {
    const matchesSearch = !searchTerm || 
      confirmation.Employee?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      confirmation.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = !typeFilter || confirmation.type === typeFilter;
    const matchesStatus = !statusFilter || confirmation.status === statusFilter;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  // Carregar dados ao montar componente
  useEffect(() => {
    loadConfirmations();
    loadStats();
  }, [selectedUnit, typeFilter, statusFilter]);

  // Função para formatar data
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('pt-BR');
  };

  // Função para obter variante do badge de status
  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'pending':
        return 'default';
      case 'confirmed':
        return 'success';
      case 'expired':
        return 'destructive';
      case 'failed':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  // Função para obter texto do status
  const getStatusText = (status) => {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'confirmed':
        return 'Confirmado';
      case 'expired':
        return 'Expirado';
      case 'failed':
        return 'Falhou';
      default:
        return status;
    }
  };

  // Função para obter texto do tipo
  const getTypeText = (type) => {
    switch (type) {
      case 'EPI':
        return 'EPI';
      case 'TRAINING':
        return 'Treinamento';
      case 'ALERT':
        return 'Alerta';
      case 'AUDIT':
        return 'Auditoria';
      default:
        return type;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header - Design Minimalista */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Mail className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Confirmações Digitais
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {confirmations.length} {confirmations.length === 1 ? 'confirmação registrada' : 'confirmações registradas'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Gerencie confirmações por email de EPIs e treinamentos
            </p>
          </div>

          <Button onClick={() => { loadConfirmations(); loadStats(); }} variant="outline" className="w-full lg:w-auto font-medium">
            <RefreshCw className="mr-2 h-4 w-4" />
            Atualizar
          </Button>
        </div>

        {/* Estatísticas - Design Minimalista */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <BarChart3 className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total</p>
                    <p className="text-3xl font-bold tracking-tight text-foreground">{stats.total || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 rounded-xl bg-muted/50">
                    <Clock className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Pendentes</p>
                    <p className="text-3xl font-bold tracking-tight text-muted-foreground">{stats.byStatus?.pending || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <CheckCircle className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Confirmadas</p>
                    <p className="text-3xl font-bold tracking-tight text-primary">{stats.byStatus?.confirmed || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 rounded-xl bg-destructive/10">
                    <AlertTriangle className="h-6 w-6 text-destructive" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Expiradas</p>
                    <p className="text-3xl font-bold tracking-tight text-destructive">{stats.byStatus?.expired || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Busca por Código - Design Minimalista */}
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
          <div className="flex flex-col sm:flex-row gap-4">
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
              disabled={searchingCode || !searchCode.trim()}
              className="font-medium"
            >
              {searchingCode ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              Buscar
            </Button>
            {searchResult && (
              <Button
                onClick={clearCodeSearch}
                variant="outline"
                className="font-medium"
              >
                Limpar
              </Button>
            )}
          </div>

          {/* Resultado da busca por código */}
          {searchResult && (
            <div className="mt-6 p-4 border border-primary/20 rounded-lg bg-primary/5">
              <div className="flex items-start justify-between mb-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <span className="font-semibold text-foreground">{searchResult.employee?.name}</span>
                    <Badge variant="outline" className="font-medium">
                      {getTypeText(searchResult.type)}
                    </Badge>
                    <Badge variant={getStatusBadgeVariant(searchResult.status)} className="font-medium">
                      {getStatusText(searchResult.status)}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground ml-10">
                    <Mail className="h-3 w-3" />
                    <span>{searchResult.email || searchResult.employee?.email}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-background/50 p-3 rounded-lg">
                {searchResult.createdAt && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3 w-3 text-muted-foreground" />
                    <span className="font-medium text-foreground">Criado: {formatDate(searchResult.createdAt)}</span>
                  </div>
                )}
                {searchResult.confirmedAt && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-3 w-3 text-primary" />
                    <span className="font-medium text-primary">Confirmado: {formatDate(searchResult.confirmedAt)}</span>
                  </div>
                )}
                {searchResult.verificationCode && (
                  <div className="flex items-center gap-2">
                    <Shield className="h-3 w-3 text-muted-foreground" />
                    <span className="font-medium text-foreground">Código: {searchResult.verificationCode}</span>
                  </div>
                )}
              </div>

              {searchResult.equipment && (
                <div className="mt-3 space-y-2">
                  <div className="text-sm bg-background/50 p-3 rounded-lg">
                    <span className="font-medium text-muted-foreground">EPI: </span>
                    <span className="text-foreground">{searchResult.equipment.description}</span>
                    {searchResult.equipment.ca && (
                      <>
                        <span className="text-muted-foreground"> | C.A.: </span>
                        <span className="text-foreground">{searchResult.equipment.ca}</span>
                      </>
                    )}
                  </div>
                  {searchResult.deliveryType && (
                    <div className="text-sm bg-primary/5 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">Tipo de Operação: </span>
                      <span className={`font-semibold ${
                        searchResult.deliveryType === 'entrega' ? 'text-green-600' : 'text-orange-600'
                      }`}>
                        {searchResult.deliveryType === 'entrega' ? 'ENTREGA' : 'DEVOLUÇÃO'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Dados de auditoria e rastreabilidade */}
              {searchResult.source === 'digital_confirmation' && searchResult.metadata?.confirmationData && (
                <div className="mt-3 space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Dados de Auditoria</h4>

                  {/* Informações do dispositivo */}
                  {searchResult.metadata.confirmationData.deviceInfo && (
                    <div className="text-sm bg-background/50 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">Dispositivo: </span>
                      <span className="text-foreground">
                        {searchResult.metadata.confirmationData.deviceInfo.browser} {searchResult.metadata.confirmationData.deviceInfo.browserVersion}
                        {' em '}
                        {searchResult.metadata.confirmationData.deviceInfo.os} {searchResult.metadata.confirmationData.deviceInfo.osVersion}
                        {' ('}{searchResult.metadata.confirmationData.deviceInfo.device}{')'}
                      </span>
                    </div>
                  )}

                  {/* IP Address */}
                  {searchResult.metadata.confirmationData.ipAddress && (
                    <div className="text-sm bg-background/50 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">IP: </span>
                      <span className="text-foreground font-mono">{searchResult.metadata.confirmationData.ipAddress}</span>
                    </div>
                  )}

                  {/* Geolocalização */}
                  {searchResult.metadata.confirmationData.geolocation && (
                    <div className="text-sm bg-background/50 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">Localização: </span>
                      <span className="text-foreground">
                        Lat: {searchResult.metadata.confirmationData.geolocation.latitude?.toFixed(6)},
                        Lng: {searchResult.metadata.confirmationData.geolocation.longitude?.toFixed(6)}
                        {searchResult.metadata.confirmationData.geolocation.accuracy && (
                          <span className="text-muted-foreground"> (±{searchResult.metadata.confirmationData.geolocation.accuracy}m)</span>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Timestamp detalhado */}
                  {searchResult.metadata.confirmationData.timestamp && (
                    <div className="text-sm bg-background/50 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">Timestamp: </span>
                      <span className="text-foreground font-mono">
                        {new Date(searchResult.metadata.confirmationData.timestamp).toLocaleString('pt-BR', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                          timeZoneName: 'short'
                        })}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filtros - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 max-w-md">
              <Input
                placeholder="Buscar por funcionário ou email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-input bg-background rounded-md text-sm font-medium"
            >
              <option value="">Todos os tipos</option>
              <option value="EPI">EPI</option>
              <option value="TRAINING">Treinamento</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-input bg-background rounded-md text-sm font-medium"
            >
              <option value="">Todos os status</option>
              <option value="pending">Pendente</option>
              <option value="confirmed">Confirmado</option>
              <option value="expired">Expirado</option>
              <option value="failed">Falhou</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Confirmações - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold">Confirmações</CardTitle>
          <CardDescription className="text-muted-foreground">
            Lista de confirmações digitais {statusFilter ? `com status "${getStatusText(statusFilter)}"` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-4 border border-border/50 rounded-lg">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-[250px]" />
                    <Skeleton className="h-4 w-[200px]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredConfirmations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="p-4 rounded-full bg-primary/10 w-fit mb-4">
                <Mail className="h-12 w-12 text-primary/60" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-semibold text-foreground mb-2">Nenhuma confirmação encontrada</h3>
                <p className="text-sm text-muted-foreground">
                  {searchTerm || typeFilter || statusFilter
                    ? "Tente ajustar os filtros de busca"
                    : "Não há confirmações pendentes no momento"}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredConfirmations.map((confirmation) => (
                <div key={confirmation.id} className="border border-border/50 rounded-xl p-6 space-y-4 hover:shadow-sm transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                        <span className="font-semibold text-foreground">{confirmation.Employee?.name}</span>
                        <Badge variant="outline" className="font-medium">
                          {getTypeText(confirmation.type)}
                        </Badge>
                        <Badge variant={getStatusBadgeVariant(confirmation.status)} className="font-medium">
                          {getStatusText(confirmation.status)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground ml-10">
                        <Mail className="h-3 w-3" />
                        <span>{confirmation.email}</span>
                      </div>
                    </div>

                    {confirmation.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleResend(confirmation.id)}
                        disabled={resendingId === confirmation.id}
                        className="font-medium"
                      >
                        {resendingId === confirmation.id ? (
                          <RefreshCw className="h-3 w-3 animate-spin" />
                        ) : (
                          <Mail className="h-3 w-3" />
                        )}
                        <span className="ml-1">Reenviar</span>
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-muted/20 p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3 w-3 text-muted-foreground" />
                      <span className="font-medium text-foreground">Criado: {formatDate(confirmation.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="font-medium text-foreground">Expira: {formatDate(confirmation.expiresAt)}</span>
                    </div>
                    {confirmation.confirmedAt && (
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-3 w-3 text-primary" />
                        <span className="font-medium text-primary">Confirmado: {formatDate(confirmation.confirmedAt)}</span>
                      </div>
                    )}
                  </div>

                  {confirmation.metadata && (
                    <div className="space-y-3">
                      <div className="text-sm bg-primary/5 p-3 rounded-lg">
                        <span className="font-medium text-muted-foreground">Detalhes: </span>
                        <span className="text-foreground">{
                          confirmation.type === 'EPI'
                            ? confirmation.metadata.equipmentDescription
                            : confirmation.metadata.trainingName
                        }</span>
                      </div>

                      {/* Dados de auditoria para confirmações já processadas */}
                      {confirmation.status === 'confirmed' && (confirmation.confirmationData || confirmation.metadata?.confirmationData) && (
                        <div className="text-xs bg-muted/20 p-3 rounded-lg space-y-2">
                          <div className="font-medium text-muted-foreground mb-2">Dados de Auditoria:</div>

                          {/* Usar confirmationData do nível raiz ou do metadata */}
                          {(() => {
                            const auditData = confirmation.confirmationData || confirmation.metadata?.confirmationData;
                            if (!auditData) return null;

                            return (
                              <>
                                {auditData.deviceInfo && (
                                  <div>
                                    <span className="font-medium">Dispositivo: </span>
                                    <span className="text-muted-foreground">
                                      {auditData.deviceInfo.browser} {auditData.deviceInfo.browserVersion} em {auditData.deviceInfo.os} {auditData.deviceInfo.osVersion}
                                      {' ('}{auditData.deviceInfo.device}{')'}
                                    </span>
                                  </div>
                                )}

                                {(confirmation.ipAddress || auditData.ipAddress) && (
                                  <div>
                                    <span className="font-medium">IP: </span>
                                    <span className="text-muted-foreground font-mono">{confirmation.ipAddress || auditData.ipAddress}</span>
                                  </div>
                                )}

                                {auditData.geolocation && (
                                  <div>
                                    <span className="font-medium">Localização: </span>
                                    <span className="text-muted-foreground">
                                      Lat: {auditData.geolocation.latitude?.toFixed(6)}, Lng: {auditData.geolocation.longitude?.toFixed(6)}
                                      {auditData.geolocation.accuracy && (
                                        <span> (±{auditData.geolocation.accuracy}m)</span>
                                      )}
                                    </span>
                                  </div>
                                )}

                                {auditData.timestamp && (
                                  <div>
                                    <span className="font-medium">Timestamp: </span>
                                    <span className="text-muted-foreground font-mono">
                                      {new Date(auditData.timestamp).toLocaleString('pt-BR', {
                                        year: 'numeric',
                                        month: '2-digit',
                                        day: '2-digit',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        second: '2-digit',
                                        timeZoneName: 'short'
                                      })}
                                    </span>
                                  </div>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DigitalConfirmations;
