import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Search, Filter, Download, Eye, ChevronLeft, ChevronRight, Clock, User, Globe, Monitor } from 'lucide-react';
import api from '@/services/api';
import { toast } from 'sonner';

const AuditPage = () => {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    startDate: null,
    endDate: null,
    action: 'ALL',
    resourceType: 'ALL',
    search: ''
  });
  const [stats, setStats] = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Opções para filtros
  const actionOptions = [
    { value: 'ALL', label: 'Todas as ações' },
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
    { value: 'ALL', label: 'Todos os recursos' },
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
        if (value && value !== '' && value !== 'ALL') {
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
      limit: 10,
      startDate: null,
      endDate: null,
      action: 'ALL',
      resourceType: 'ALL',
      search: ''
    });
  };

  // Formatar data
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('pt-BR');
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

  // Abrir detalhes do log
  const openLogDetails = (log) => {
    setSelectedLog(log);
    setDetailsOpen(true);
  };

  // Formatar JSON para exibição
  const formatJSON = (data) => {
    if (!data) return 'N/A';
    if (typeof data === 'string') {
      try {
        return JSON.stringify(JSON.parse(data), null, 2);
      } catch {
        return data;
      }
    }
    return JSON.stringify(data, null, 2);
  };

  // Exportar relatório
  const exportReport = async () => {
    try {
      setLoading(true);

      // Buscar todos os logs com os filtros atuais (sem paginação)
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== '' && value !== 'ALL' && key !== 'page' && key !== 'limit') {
          if (key === 'startDate' || key === 'endDate') {
            params.append(key, value.toISOString());
          } else {
            params.append(key, value);
          }
        }
      });

      // Buscar todos os registros para exportação
      params.append('limit', '10000'); // Limite alto para pegar todos
      params.append('page', '1');

      const response = await api.get(`/audit/logs?${params.toString()}`);

      if (response.data.success) {
        const logs = response.data.data;

        // Preparar dados para CSV
        const csvData = logs.map(log => ({
          'Data/Hora': formatDate(log.createdAt),
          'Usuário': log.userName || log.userEmail,
          'Email': log.userEmail,
          'Ação': getActionLabel(log.action),
          'Tipo de Recurso': log.resourceType,
          'Nome do Recurso': log.resourceName || '',
          'Descrição': log.description,
          'Status': log.success ? 'Sucesso' : 'Falha',
          'IP': log.ipAddress || '',
          'Duração (ms)': log.duration || '',
          'Erro': log.errorMessage || ''
        }));

        // Converter para CSV
        const csvContent = convertToCSV(csvData);

        // Baixar arquivo
        downloadCSV(csvContent, `auditoria-${new Date().toISOString().split('T')[0]}.csv`);

        toast.success('Relatório exportado com sucesso!');
      }
    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
      toast.error('Erro ao exportar relatório');
    } finally {
      setLoading(false);
    }
  };

  // Converter dados para CSV
  const convertToCSV = (data) => {
    if (!data.length) return '';

    const headers = Object.keys(data[0]);
    const csvHeaders = headers.join(',');

    const csvRows = data.map(row =>
      headers.map(header => {
        const value = row[header] || '';
        // Escapar aspas e quebras de linha
        const escapedValue = String(value).replace(/"/g, '""');
        return `"${escapedValue}"`;
      }).join(',')
    );

    return [csvHeaders, ...csvRows].join('\n');
  };

  // Baixar arquivo CSV
  const downloadCSV = (csvContent, filename) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');

    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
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
                <Monitor className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Auditoria do Sistema
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {pagination.totalItems || 0} {pagination.totalItems === 1 ? 'registro encontrado' : 'registros encontrados'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Histórico completo de ações realizadas no sistema
            </p>
          </div>

          <Button
            variant="outline"
            className="w-full lg:w-auto gap-2 font-medium"
            onClick={exportReport}
            disabled={loading}
          >
            <Download className="h-4 w-4" />
            {loading ? 'Exportando...' : 'Exportar Relatório'}
          </Button>
        </div>
      </div>

      {/* Estatísticas - Design Minimalista */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Monitor className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total de Ações</p>
                  <p className="text-3xl font-bold tracking-tight text-foreground">{stats.totalActions}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Clock className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Ações Hoje</p>
                  <p className="text-3xl font-bold tracking-tight text-foreground">
                    {stats.actionsPerDay[stats.actionsPerDay.length - 1]?.count || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Usuários Ativos</p>
                  <p className="text-3xl font-bold tracking-tight text-foreground">{stats.actionsByUser.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Globe className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Ação Mais Comum</p>
                  <p className="text-lg font-bold tracking-tight text-foreground">
                    {stats.actionsByType[0]?.label || 'N/A'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtros - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-3 text-lg font-semibold">
            <div className="p-2 rounded-lg bg-primary/10">
              <Filter className="h-5 w-5 text-primary" />
            </div>
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Busca */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Buscar</label>
              <Input
                placeholder="Buscar por descrição, usuário..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>

            {/* Ação */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Ação</label>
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
              <label className="text-sm font-medium text-foreground">Tipo de Recurso</label>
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
              <label className="text-sm font-medium text-foreground">Data Inicial</label>
              <Input
                type="date"
                value={filters.startDate ? filters.startDate.toISOString().split('T')[0] : ''}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  startDate: e.target.value ? new Date(e.target.value) : null
                }))}
              />
            </div>
          </div>

          {/* Segunda linha de filtros */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Data Final */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Data Final</label>
              <Input
                type="date"
                value={filters.endDate ? filters.endDate.toISOString().split('T')[0] : ''}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  endDate: e.target.value ? new Date(e.target.value) : null
                }))}
              />
            </div>

            {/* Espaços vazios para alinhamento */}
            <div></div>
            <div></div>
            <div></div>
          </div>

          <div className="flex gap-3">
            <Button onClick={applyFilters} className="font-medium">Aplicar Filtros</Button>
            <Button variant="outline" onClick={clearFilters} className="font-medium">Limpar</Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Logs - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold">Logs de Auditoria</CardTitle>
          <CardDescription className="text-muted-foreground">
            {pagination.totalItems ? `${pagination.totalItems} registros encontrados` : 'Carregando...'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {loading ? (
            <div className="text-center py-12">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                <Monitor className="h-12 w-12 text-primary/60 animate-pulse" />
              </div>
              <p className="text-lg font-semibold text-foreground">Carregando logs...</p>
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="text-center py-12">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                <Monitor className="h-12 w-12 text-primary/60" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground mb-2">Nenhum log encontrado</p>
                <p className="text-sm text-muted-foreground">Tente ajustar os filtros aplicados</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="border border-border/50 rounded-xl p-6 hover:shadow-sm transition-all duration-200"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-3 flex-1">
                      <div className="flex items-center gap-3">
                        <Badge variant={getActionBadgeColor(log.action, log.success)} className="font-medium">
                          {getActionLabel(log.action)}
                        </Badge>
                        {!log.success && (
                          <Badge variant="destructive" className="font-medium">Falhou</Badge>
                        )}
                        <span className="text-sm font-medium text-muted-foreground">
                          {formatDate(log.createdAt)}
                        </span>
                      </div>

                      <p className="text-sm text-foreground">{log.description}</p>

                      <div className="flex items-center gap-4 text-xs bg-muted/20 p-2 rounded-lg">
                        <span className="font-medium text-foreground">Usuário: {log.userName || log.userEmail}</span>
                        {log.resourceName && (
                          <span className="font-medium text-foreground">Recurso: {log.resourceName}</span>
                        )}
                        {log.ipAddress && (
                          <span className="font-medium text-foreground">IP: {log.ipAddress}</span>
                        )}
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-2 font-medium"
                      onClick={() => openLogDetails(log)}
                    >
                      <Eye className="h-4 w-4" />
                      Detalhes
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Paginação Melhorada */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
              {/* Informações da paginação */}
              <div className="text-sm text-muted-foreground">
                Mostrando {((pagination.currentPage - 1) * filters.limit) + 1} a{' '}
                {Math.min(pagination.currentPage * filters.limit, pagination.totalItems)} de{' '}
                {pagination.totalItems} registros
              </div>

              {/* Controles de paginação */}
              <div className="flex items-center gap-2">
                {/* Seletor de itens por página */}
                <div className="flex items-center gap-2 mr-4">
                  <span className="text-sm text-muted-foreground">Itens por página:</span>
                  <Select
                    value={filters.limit.toString()}
                    onValueChange={(value) => setFilters(prev => ({
                      ...prev,
                      limit: parseInt(value),
                      page: 1
                    }))}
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

                {/* Botões de navegação */}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Anterior
                </Button>

                {/* Números das páginas */}
                <div className="flex items-center gap-1">
                  {(() => {
                    const currentPage = pagination.currentPage;
                    const totalPages = pagination.totalPages;
                    const pages = [];

                    // Lógica para mostrar páginas relevantes
                    let startPage = Math.max(1, currentPage - 2);
                    let endPage = Math.min(totalPages, currentPage + 2);

                    // Ajustar se estivermos no início ou fim
                    if (currentPage <= 3) {
                      endPage = Math.min(5, totalPages);
                    }
                    if (currentPage >= totalPages - 2) {
                      startPage = Math.max(1, totalPages - 4);
                    }

                    // Primeira página
                    if (startPage > 1) {
                      pages.push(
                        <Button
                          key={1}
                          variant={1 === currentPage ? "default" : "outline"}
                          size="sm"
                          onClick={() => setFilters(prev => ({ ...prev, page: 1 }))}
                          className="w-10"
                        >
                          1
                        </Button>
                      );
                      if (startPage > 2) {
                        pages.push(<span key="ellipsis1" className="px-2">...</span>);
                      }
                    }

                    // Páginas do meio
                    for (let i = startPage; i <= endPage; i++) {
                      pages.push(
                        <Button
                          key={i}
                          variant={i === currentPage ? "default" : "outline"}
                          size="sm"
                          onClick={() => setFilters(prev => ({ ...prev, page: i }))}
                          className="w-10"
                        >
                          {i}
                        </Button>
                      );
                    }

                    // Última página
                    if (endPage < totalPages) {
                      if (endPage < totalPages - 1) {
                        pages.push(<span key="ellipsis2" className="px-2">...</span>);
                      }
                      pages.push(
                        <Button
                          key={totalPages}
                          variant={totalPages === currentPage ? "default" : "outline"}
                          size="sm"
                          onClick={() => setFilters(prev => ({ ...prev, page: totalPages }))}
                          className="w-10"
                        >
                          {totalPages}
                        </Button>
                      );
                    }

                    return pages;
                  })()}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                >
                  Próxima
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Detalhes do Log */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Detalhes do Log de Auditoria
            </DialogTitle>
            <DialogDescription>
              Informações completas sobre a ação realizada no sistema
            </DialogDescription>
          </DialogHeader>

          {selectedLog && (
            <div className="space-y-6">
              {/* Informações Básicas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Informações Temporais
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div>
                      <span className="text-sm font-medium">Data/Hora:</span>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(selectedLog.createdAt)}
                      </p>
                    </div>
                    {selectedLog.duration && (
                      <div>
                        <span className="text-sm font-medium">Duração:</span>
                        <p className="text-sm text-muted-foreground">
                          {selectedLog.duration}ms
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Informações do Usuário
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div>
                      <span className="text-sm font-medium">Nome:</span>
                      <p className="text-sm text-muted-foreground">
                        {selectedLog.userName || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium">Email:</span>
                      <p className="text-sm text-muted-foreground">
                        {selectedLog.userEmail}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Globe className="h-4 w-4" />
                      Informações de Rede
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div>
                      <span className="text-sm font-medium">Endereço IP:</span>
                      <p className="text-sm text-muted-foreground">
                        {selectedLog.ipAddress || 'N/A'}
                      </p>
                    </div>
                    {selectedLog.userAgent && (
                      <div>
                        <span className="text-sm font-medium">User Agent:</span>
                        <p className="text-sm text-muted-foreground break-all">
                          {selectedLog.userAgent}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Monitor className="h-4 w-4" />
                      Informações da Ação
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div>
                      <span className="text-sm font-medium">Ação:</span>
                      <div className="mt-1">
                        <Badge variant={getActionBadgeColor(selectedLog.action, selectedLog.success)}>
                          {getActionLabel(selectedLog.action)}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <span className="text-sm font-medium">Tipo de Recurso:</span>
                      <p className="text-sm text-muted-foreground">
                        {selectedLog.resourceType}
                      </p>
                    </div>
                    {selectedLog.resourceName && (
                      <div>
                        <span className="text-sm font-medium">Nome do Recurso:</span>
                        <p className="text-sm text-muted-foreground">
                          {selectedLog.resourceName}
                        </p>
                      </div>
                    )}
                    <div>
                      <span className="text-sm font-medium">Status:</span>
                      <div className="mt-1">
                        <Badge variant={selectedLog.success ? "default" : "destructive"}>
                          {selectedLog.success ? "Sucesso" : "Falha"}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Descrição */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Descrição</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{selectedLog.description}</p>
                </CardContent>
              </Card>

              {/* Dados Antigos e Novos */}
              {(selectedLog.oldValues || selectedLog.newValues) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {selectedLog.oldValues && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm">Dados Anteriores</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <pre className="text-xs bg-muted p-3 rounded-md overflow-x-auto">
                          {formatJSON(selectedLog.oldValues)}
                        </pre>
                      </CardContent>
                    </Card>
                  )}

                  {selectedLog.newValues && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm">Dados Novos</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <pre className="text-xs bg-muted p-3 rounded-md overflow-x-auto">
                          {formatJSON(selectedLog.newValues)}
                        </pre>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Mensagem de Erro */}
              {selectedLog.errorMessage && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm text-destructive">Mensagem de Erro</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-destructive">{selectedLog.errorMessage}</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AuditPage;
