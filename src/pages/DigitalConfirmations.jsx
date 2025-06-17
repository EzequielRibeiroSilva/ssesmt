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
  ExternalLink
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

      const response = await api.get('/confirmations/pending', { params });
      setConfirmations(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar confirmações:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar confirmações pendentes",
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
  }, [selectedUnit]);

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
                    <div className="text-sm bg-primary/5 p-3 rounded-lg">
                      <span className="font-medium text-muted-foreground">Detalhes: </span>
                      <span className="text-foreground">{
                        confirmation.type === 'EPI'
                          ? confirmation.metadata.equipmentDescription
                          : confirmation.metadata.trainingName
                      }</span>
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
