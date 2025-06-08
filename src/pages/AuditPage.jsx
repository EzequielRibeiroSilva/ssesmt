import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Search, Filter, Download, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import api from '@/services/api';
import { toast } from 'sonner';

const AuditPage = () => {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    page: 1,
    limit: 50,
    startDate: null,
    endDate: null,
    action: '',
    resourceType: '',
    search: ''
  });
  const [stats, setStats] = useState(null);

  // Opções para filtros
  const actionOptions = [
    { value: '', label: 'Todas as ações' },
    { value: 'LOGIN', label: 'Login' },
    { value: 'LOGOUT', label: 'Logout' },
    { value: 'EMPLOYEE_CREATE', label: 'Funcionário Criado' },
    { value: 'EMPLOYEE_UPDATE', label: 'Funcionário Atualizado' },
    { value: 'EMPLOYEE_DELETE', label: 'Funcionário Excluído' },
    { value: 'EPI_DELIVERY_CREATE', label: 'Entrega de EPI' },
    { value: 'EPI_DELIVERY_UPDATE', label: 'Entrega Atualizada' },
    { value: 'EQUIPMENT_CREATE', label: 'Equipamento Criado' },
    { value: 'ALERT_RESOLVE', label: 'Alerta Resolvido' },
    { value: 'REPORT_GENERATE', label: 'Relatório Gerado' }
  ];

  const resourceTypeOptions = [
    { value: '', label: 'Todos os recursos' },
    { value: 'EMPLOYEE', label: 'Funcionário' },
    { value: 'EQUIPMENT', label: 'Equipamento' },
    { value: 'EPI_DELIVERY', label: 'Entrega de EPI' },
    { value: 'ALERT', label: 'Alerta' },
    { value: 'REPORT', label: 'Relatório' },
    { value: 'SYSTEM', label: 'Sistema' }
  ];

  // Carregar logs de auditoria
  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== '') {
          if (key === 'startDate' || key === 'endDate') {
            params.append(key, value.toISOString());
          } else {
            params.append(key, value);
          }
        }
      });

      const response = await api.get(`/audit/logs?${params.toString()}`);
      
      if (response.data.success) {
        setAuditLogs(response.data.data);
        setPagination(response.data.pagination);
      }
    } catch (error) {
      console.error('Erro ao carregar logs de auditoria:', error);
      toast.error('Erro ao carregar logs de auditoria');
    } finally {
      setLoading(false);
    }
  };

  // Carregar estatísticas
  const loadStats = async () => {
    try {
      const response = await api.get('/audit/stats?period=30');
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  useEffect(() => {
    loadAuditLogs();
    loadStats();
  }, [filters]);

  // Aplicar filtros
  const applyFilters = () => {
    setFilters(prev => ({ ...prev, page: 1 }));
  };

  // Limpar filtros
  const clearFilters = () => {
    setFilters({
      page: 1,
      limit: 50,
      startDate: null,
      endDate: null,
      action: '',
      resourceType: '',
      search: ''
    });
  };

  // Formatar data
  const formatDate = (dateString) => {
    return format(new Date(dateString), 'dd/MM/yyyy HH:mm', { locale: ptBR });
  };

  // Obter cor do badge baseado na ação
  const getActionBadgeColor = (action, success) => {
    if (!success) return 'destructive';
    
    switch (action) {
      case 'LOGIN':
        return 'default';
      case 'LOGOUT':
        return 'secondary';
      case 'EMPLOYEE_CREATE':
      case 'EQUIPMENT_CREATE':
      case 'EPI_DELIVERY_CREATE':
        return 'default';
      case 'EMPLOYEE_UPDATE':
      case 'EPI_DELIVERY_UPDATE':
        return 'secondary';
      case 'EMPLOYEE_DELETE':
        return 'destructive';
      case 'ALERT_RESOLVE':
        return 'default';
      case 'REPORT_GENERATE':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  // Obter label da ação
  const getActionLabel = (action) => {
    const option = actionOptions.find(opt => opt.value === action);
    return option ? option.label : action;
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Auditoria do Sistema</h1>
          <p className="text-muted-foreground">
            Histórico completo de ações realizadas no sistema
          </p>
        </div>
        <Button variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          Exportar Relatório
        </Button>
      </div>

      {/* Estatísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total de Ações</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalActions}</div>
              <p className="text-xs text-muted-foreground">Últimos 30 dias</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Ações Hoje</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.actionsPerDay[stats.actionsPerDay.length - 1]?.count || 0}
              </div>
              <p className="text-xs text-muted-foreground">Ações registradas hoje</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Usuários Ativos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.actionsByUser.length}</div>
              <p className="text-xs text-muted-foreground">Usuários com atividade</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Ação Mais Comum</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm font-bold">
                {stats.actionsByType[0]?.label || 'N/A'}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.actionsByType[0]?.count || 0} ocorrências
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Busca */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por descrição, usuário..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Ação */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Ação</label>
              <Select
                value={filters.action}
                onValueChange={(value) => setFilters(prev => ({ ...prev, action: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar ação" />
                </SelectTrigger>
                <SelectContent>
                  {actionOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Tipo de Recurso */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Tipo de Recurso</label>
              <Select
                value={filters.resourceType}
                onValueChange={(value) => setFilters(prev => ({ ...prev, resourceType: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar recurso" />
                </SelectTrigger>
                <SelectContent>
                  {resourceTypeOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Data Inicial */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Data Inicial</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !filters.startDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {filters.startDate ? (
                      format(filters.startDate, "dd/MM/yyyy", { locale: ptBR })
                    ) : (
                      "Selecionar data"
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={filters.startDate}
                    onSelect={(date) => setFilters(prev => ({ ...prev, startDate: date }))}
                    initialFocus
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={applyFilters}>Aplicar Filtros</Button>
            <Button variant="outline" onClick={clearFilters}>Limpar</Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Logs */}
      <Card>
        <CardHeader>
          <CardTitle>Logs de Auditoria</CardTitle>
          <CardDescription>
            {pagination.totalItems ? `${pagination.totalItems} registros encontrados` : 'Carregando...'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Carregando logs...</div>
          ) : auditLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum log encontrado com os filtros aplicados
            </div>
          ) : (
            <div className="space-y-4">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={getActionBadgeColor(log.action, log.success)}>
                          {getActionLabel(log.action)}
                        </Badge>
                        {!log.success && (
                          <Badge variant="destructive">Falhou</Badge>
                        )}
                        <span className="text-sm text-muted-foreground">
                          {formatDate(log.createdAt)}
                        </span>
                      </div>
                      
                      <p className="text-sm">{log.description}</p>
                      
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>Usuário: {log.userName || log.userEmail}</span>
                        {log.resourceName && (
                          <span>Recurso: {log.resourceName}</span>
                        )}
                        {log.ipAddress && (
                          <span>IP: {log.ipAddress}</span>
                        )}
                      </div>
                    </div>
                    
                    <Button variant="ghost" size="sm" className="gap-2">
                      <Eye className="h-4 w-4" />
                      Detalhes
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Paginação */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <Button
                variant="outline"
                disabled={!pagination.hasPrevPage}
                onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
              >
                Anterior
              </Button>
              <span className="flex items-center px-4 text-sm">
                Página {pagination.currentPage} de {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={!pagination.hasNextPage}
                onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
              >
                Próxima
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AuditPage;
