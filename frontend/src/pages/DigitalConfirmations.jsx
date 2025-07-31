import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  MessageCircle,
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
  Eye,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
import api from '@/services/api';

const DigitalConfirmations = () => {
  const [stats, setStats] = useState(null);
  const [searchCode, setSearchCode] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchingCode, setSearchingCode] = useState(false);
  const [confirmations, setConfirmations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [resendingId, setResendingId] = useState(null);

  // Estados para paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const { toast } = useToast();
  const { selectedUnit } = useUnit();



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

  // Carregar confirmações
  const loadConfirmations = async () => {
    try {
      setLoading(true);
      const params = {};

      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log('🔍 Carregando confirmações com parâmetros:', params);
      const response = await api.get('/confirmations', { params });
      console.log('📊 Resposta da API /confirmations:', response.data);
      console.log('👥 Confirmações recebidas:', response.data.data);

      // Verificar estrutura dos dados
      if (response.data.data && response.data.data.length > 0) {
        console.log('🔍 Primeira confirmação (estrutura):', response.data.data[0]);
        console.log('👤 Dados do employee na primeira confirmação:', response.data.data[0].Employee);
      }

      setConfirmations(response.data.data || []);
    } catch (error) {
      console.error('❌ Erro ao carregar confirmações:', error);
      setConfirmations([]);
    } finally {
      setLoading(false);
    }
  };

  // Reenviar confirmação
  const handleResend = async (confirmationId) => {
    try {
      setResendingId(confirmationId);

      const response = await api.post(`/confirmations/${confirmationId}/resend`);

      if (response.data.success) {
        toast({
          title: "WhatsApp reenviado!",
          description: "WhatsApp de confirmação foi reenviado com sucesso",
        });
      }
    } catch (error) {
      console.error('Erro ao reenviar confirmação:', error);
      toast({
        title: "Erro",
        description: "Erro ao reenviar WhatsApp de confirmação",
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



  // Carregar dados ao montar componente
  useEffect(() => {
    loadStats();
    loadConfirmations();
  }, [selectedUnit]);

  // Filtrar confirmações baseado no filtro de status
  const filteredConfirmations = statusFilter && statusFilter !== 'all'
    ? confirmations.filter(conf => conf.status === statusFilter)
    : confirmations;

  // Função para formatar data
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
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

  // Função para reenviar confirmação
  const handleResendConfirmation = async (confirmationId) => {
    try {
      setResendingId(confirmationId);

      const response = await api.post(`/confirmations/${confirmationId}/resend`);

      if (response.data.success) {
        toast({
          title: "Sucesso",
          description: "Confirmação reenviada com sucesso!",
        });

        // Recarregar confirmações
        loadConfirmations();
      }
    } catch (error) {
      console.error('Erro ao reenviar confirmação:', error);
      toast({
        title: "Erro",
        description: "Erro ao reenviar confirmação. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setResendingId(null);
    }
  };

  // Funções de paginação
  const totalPages = Math.ceil(filteredConfirmations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentConfirmations = filteredConfirmations.slice(startIndex, endIndex);



  const goToPage = (page) => {
    setCurrentPage(page);
  };

  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  // Reset página quando filtro mudar
  const handleStatusFilterChange = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  return (
    <div className="space-y-8">
      {/* Header - Design Minimalista */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <MessageCircle className="h-6 w-6 text-primary" />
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
              Gerencie confirmações por WhatsApp de EPIs e treinamentos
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

          {/* Resultado da busca por código - Card Completo */}
          {searchResult && (
            <div className="mt-6 border border-border/50 rounded-xl p-6 space-y-4 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between">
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
                    <MessageCircle className="h-3 w-3" />
                    <span>{searchResult.whatsappNumber || searchResult.employee?.phone}</span>
                  </div>
                </div>
              </div>

              {/* Informações de Data */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-background/50 p-3 rounded-lg">
                {searchResult.createdAt && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3 w-3 text-muted-foreground" />
                    <span className="font-medium text-foreground">Criado: {formatDate(searchResult.createdAt)}</span>
                  </div>
                )}
                {searchResult.expiresAt && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="font-medium text-foreground">Expira: {formatDate(searchResult.expiresAt)}</span>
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

              {/* Informação do usuário responsável */}
              {searchResult.registeredBy && (
                <div className="text-sm bg-background/50 p-3 rounded-lg">
                  <span className="font-medium text-muted-foreground">Registrado por: </span>
                  <span className="text-foreground">{searchResult.registeredBy}</span>
                </div>
              )}

              {/* Dados de auditoria e rastreabilidade */}
              {searchResult.status === 'confirmed' && (
                <div className="mt-3 space-y-3">
                  <h4 className="text-sm font-semibold text-foreground">Dados de Auditoria</h4>

                  {/* Informações do dispositivo */}
                  {searchResult.confirmationData?.deviceInfo && (
                    <div className="text-sm bg-background/50 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">Dispositivo: </span>
                      <span className="text-foreground">
                        {searchResult.confirmationData.deviceInfo.browser} {searchResult.confirmationData.deviceInfo.version || searchResult.confirmationData.deviceInfo.browserVersion}
                        {' em '}
                        {searchResult.confirmationData.deviceInfo.os} {searchResult.confirmationData.deviceInfo.osVersion}
                        {' ('}{searchResult.confirmationData.deviceInfo.deviceType || searchResult.confirmationData.deviceInfo.device}{')'}
                      </span>
                    </div>
                  )}

                  {/* IP Address */}
                  {(searchResult.ipAddress || searchResult.confirmationData?.ipAddress) && (
                    <div className="text-sm bg-background/50 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">IP: </span>
                      <span className="text-foreground font-mono">{searchResult.ipAddress || searchResult.confirmationData.ipAddress}</span>
                    </div>
                  )}

                  {/* Geolocalização */}
                  {searchResult.confirmationData?.geolocation && (
                    <div className="text-sm bg-background/50 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">Localização: </span>
                      <span className="text-foreground">
                        Lat: {searchResult.confirmationData.geolocation.latitude?.toFixed(6)},
                        Lng: {searchResult.confirmationData.geolocation.longitude?.toFixed(6)}
                        {searchResult.confirmationData.geolocation.accuracy && (
                          <span className="text-muted-foreground"> (±{searchResult.confirmationData.geolocation.accuracy}m)</span>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Timestamp detalhado */}
                  {(searchResult.confirmedAt || searchResult.confirmationData?.timestamp) && (
                    <div className="text-sm bg-background/50 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">Timestamp: </span>
                      <span className="text-foreground font-mono">
                        {new Date(searchResult.confirmedAt || searchResult.confirmationData.timestamp).toLocaleString('pt-BR', {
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

      {/* Lista de Confirmações */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="text-lg font-semibold">Lista de Confirmações</CardTitle>
              <CardDescription className="text-muted-foreground">
                {filteredConfirmations.length} {filteredConfirmations.length === 1 ? 'confirmação encontrada' : 'confirmações encontradas'}
              </CardDescription>
            </div>

            {/* Filtro por Status */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Filtrar por status:</span>
              <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Todos os status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="confirmed">Confirmado</SelectItem>
                  <SelectItem value="expired">Expirado</SelectItem>
                  <SelectItem value="failed">Falhou</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {loading ? (
            <div className="text-center py-12">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                <MessageCircle className="h-12 w-12 text-primary/60 animate-pulse" />
              </div>
              <p className="text-lg font-semibold text-foreground">Carregando confirmações...</p>
            </div>
          ) : currentConfirmations.length === 0 ? (
            <div className="text-center py-12">
              <div className="flex flex-col items-center space-y-3">
                <div className="p-4 rounded-full bg-primary/10 w-fit">
                  <MessageCircle className="h-12 w-12 text-primary/60" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-foreground">
                    {statusFilter ? 'Nenhuma confirmação encontrada para este status' : 'Nenhuma confirmação registrada'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {statusFilter ? 'Tente alterar o filtro de status' : 'As confirmações aparecerão aqui quando forem enviadas'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50">
                  <TableHead className="font-semibold text-foreground">Colaborador</TableHead>
                  <TableHead className="font-semibold text-foreground">Tipo</TableHead>
                  <TableHead className="font-semibold text-foreground">Status</TableHead>
                  <TableHead className="font-semibold text-foreground">Enviado em</TableHead>
                  <TableHead className="font-semibold text-foreground">Confirmado em</TableHead>
                  <TableHead className="w-[100px] font-semibold text-foreground">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentConfirmations.map((confirmation) => (
                  <TableRow key={confirmation.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">
                            {confirmation.Employee?.name || confirmation.employee?.name || 'Nome não informado'}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Mat: {confirmation.Employee?.matricula || confirmation.employee?.matricula || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-medium">
                        {getTypeText(confirmation.type)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(confirmation.status)} className="font-medium">
                        {getStatusText(confirmation.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {confirmation.createdAt ? formatDate(confirmation.createdAt) : 'N/A'}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {confirmation.confirmedAt ? formatDate(confirmation.confirmedAt) : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {confirmation.status === 'pending' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleResendConfirmation(confirmation.id)}
                            disabled={resendingId === confirmation.id}
                            className="font-medium"
                          >
                            <RefreshCw className={`h-4 w-4 ${resendingId === confirmation.id ? 'animate-spin' : ''}`} />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSearchCode(confirmation.token);
                            handleSearchCode();
                          }}
                          className="font-medium"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Paginação Melhorada - Estilo Employees */}
      {filteredConfirmations.length > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t bg-background">
          {/* Informações da paginação */}
          <div className="text-sm text-muted-foreground font-medium">
            Mostrando {startIndex + 1} a {Math.min(endIndex, filteredConfirmations.length)} de {filteredConfirmations.length} registros
          </div>

          {/* Controles de paginação */}
          <div className="flex flex-wrap items-center gap-4">
            {/* Seletor de itens por página */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground whitespace-nowrap">Itens por página:</span>
              <Select
                value={itemsPerPage.toString()}
                onValueChange={(value) => {
                  setItemsPerPage(parseInt(value));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Navegação simplificada */}
            <div className="flex items-center gap-2">
              {/* Botão Anterior */}
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={goToPreviousPage}
                className="flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Button>

              {/* Informação da página atual */}
              <div className="flex items-center gap-2 px-3 py-1 bg-muted rounded-md">
                <span className="text-sm font-medium">
                  Página {currentPage} de {totalPages}
                </span>
              </div>

              {/* Botão Próxima */}
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={goToNextPage}
                className="flex items-center gap-1"
              >
                Próxima
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default DigitalConfirmations;
