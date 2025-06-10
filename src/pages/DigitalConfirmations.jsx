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
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Confirmações Digitais</h1>
          <p className="text-muted-foreground">
            Gerencie confirmações por email de EPIs e treinamentos
          </p>
        </div>
        <Button onClick={() => { loadConfirmations(); loadStats(); }} variant="outline">
          <RefreshCw className="mr-2 h-4 w-4" />
          Atualizar
        </Button>
      </div>

      {/* Estatísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total || 0}</div>
              <p className="text-xs text-muted-foreground">
                Confirmações registradas
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pendentes</CardTitle>
              <Clock className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.byStatus?.pending || 0}</div>
              <p className="text-xs text-muted-foreground">
                Aguardando confirmação
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Confirmadas</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.byStatus?.confirmed || 0}</div>
              <p className="text-xs text-muted-foreground">
                Confirmações concluídas
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Expiradas</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.byStatus?.expired || 0}</div>
              <p className="text-xs text-muted-foreground">
                Links expirados
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtros */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por funcionário ou email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-input bg-background rounded-md text-sm"
            >
              <option value="">Todos os tipos</option>
              <option value="EPI">EPI</option>
              <option value="TRAINING">Treinamento</option>
            </select>
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-input bg-background rounded-md text-sm"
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

      {/* Lista de Confirmações */}
      <Card>
        <CardHeader>
          <CardTitle>Confirmações</CardTitle>
          <CardDescription>
            Lista de confirmações digitais {statusFilter ? `com status "${getStatusText(statusFilter)}"` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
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
              <Mail className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma confirmação encontrada</h3>
              <p className="text-muted-foreground text-center">
                {searchTerm || typeFilter || statusFilter
                  ? "Tente ajustar os filtros de busca"
                  : "Não há confirmações pendentes no momento"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredConfirmations.map((confirmation) => (
                <div key={confirmation.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{confirmation.Employee?.name}</span>
                        <Badge variant="outline">
                          {getTypeText(confirmation.type)}
                        </Badge>
                        <Badge variant={getStatusBadgeVariant(confirmation.status)}>
                          {getStatusText(confirmation.status)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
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
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3 w-3 text-muted-foreground" />
                      <span>Criado: {formatDate(confirmation.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span>Expira: {formatDate(confirmation.expiresAt)}</span>
                    </div>
                    {confirmation.confirmedAt && (
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-3 w-3 text-green-500" />
                        <span>Confirmado: {formatDate(confirmation.confirmedAt)}</span>
                      </div>
                    )}
                  </div>
                  
                  {confirmation.metadata && (
                    <div className="text-sm text-muted-foreground">
                      <strong>Detalhes:</strong> {
                        confirmation.type === 'EPI' 
                          ? confirmation.metadata.equipmentDescription
                          : confirmation.metadata.trainingName
                      }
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
