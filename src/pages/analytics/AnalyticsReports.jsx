import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useUnit } from '@/context/UnitContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  FileText, 
  Download, 
  Calendar as CalendarIcon,
  Filter,
  Search,
  Eye,
  Share,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileSpreadsheet,
  FileImage,
  Mail,
  Shield,
  Users,
  HardHat
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dashboardService from '@/services/dashboard.service';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const AnalyticsReports = () => {
  const { user } = useAuth();
  const { selectedUnit } = useUnit();
  
  // Estados
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showNewReportModal, setShowNewReportModal] = React.useState(false);
  const [showViewModal, setShowViewModal] = React.useState(false);
  const [selectedReport, setSelectedReport] = React.useState(null);
  const [newReportType, setNewReportType] = React.useState('general');
  const [dateRange, setDateRange] = useState({ from: null, to: null });
  const [reports, setReports] = useState([]);
  const [templates, setTemplates] = useState([]);

  // Carregar dados
  useEffect(() => {
    loadReportsData();
  }, [selectedUnit]);

  const loadReportsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const unitId = selectedUnit?.id || null;

      // Buscar dados de relatórios da API
      const generalData = await dashboardService.getReportsData(unitId, null, null, 'general');
      const complianceData = await dashboardService.getReportsData(unitId, null, null, 'compliance');
      const activityData = await dashboardService.getReportsData(unitId, null, null, 'activity');

      // Simular relatórios baseados nos dados reais
      const mockReports = [
        {
          id: 1,
          name: `Relatório Geral - ${new Date().toLocaleDateString('pt-BR')}`,
          type: 'general',
          status: 'completed',
          createdAt: new Date().toISOString(),
          generatedBy: 'Sistema',
          format: 'PDF',
          size: '2.3 MB',
          downloads: 0,
          description: `Relatório geral com ${generalData.data?.summary?.totalEmployees || 0} funcionários e ${generalData.data?.summary?.totalDeliveries || 0} entregas`,
          data: generalData.data
        },
        {
          id: 2,
          name: `Análise de Conformidade - ${new Date().toLocaleDateString('pt-BR')}`,
          type: 'compliance',
          status: 'completed',
          createdAt: new Date().toISOString(),
          generatedBy: 'Sistema',
          format: 'Excel',
          size: '1.8 MB',
          downloads: 0,
          description: `Análise de conformidade com ${complianceData.data?.employees?.length || 0} funcionários avaliados`,
          data: complianceData.data
        },
        {
          id: 3,
          name: `Relatório de Atividade - ${new Date().toLocaleDateString('pt-BR')}`,
          type: 'activity',
          status: 'completed',
          createdAt: new Date().toISOString(),
          generatedBy: 'Sistema',
          format: 'PDF',
          size: '1.2 MB',
          downloads: 0,
          description: `Relatório de atividade com dados de ${activityData.data?.employees?.length || 0} funcionários`,
          data: activityData.data
        }
      ];

      const mockTemplates = [
        {
          id: 1,
          name: 'Relatório Geral',
          type: 'general',
          description: 'Relatório completo com resumo geral do sistema',
          fields: ['Funcionários', 'Entregas', 'Confirmações', 'Setores'],
          frequency: 'Mensal'
        },
        {
          id: 2,
          name: 'Análise de Conformidade',
          type: 'compliance',
          description: 'Análise detalhada de conformidade por funcionário',
          fields: ['Funcionário', 'EPIs Ativos', 'EPIs Vencendo', 'Status'],
          frequency: 'Trimestral'
        },
        {
          id: 3,
          name: 'Relatório de Atividade',
          type: 'activity',
          description: 'Relatório de atividade e engajamento dos funcionários',
          fields: ['Funcionário', 'Entregas', 'Confirmações', 'Score'],
          frequency: 'Mensal'
        }
      ];

      setReports(mockReports);
      setTemplates(mockTemplates);

    } catch (err) {
      console.error('Erro ao carregar relatórios:', err);
      setError('Erro ao carregar relatórios. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'epi': return <HardHat className="h-4 w-4" />;
      case 'compliance': return <Shield className="h-4 w-4" />;
      case 'confirmations': return <Mail className="h-4 w-4" />;
      case 'training': return <Users className="h-4 w-4" />;
      case 'audit': return <FileText className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case 'epi': return 'EPIs';
      case 'compliance': return 'Conformidade';
      case 'confirmations': return 'Confirmações';
      case 'training': return 'Treinamentos';
      case 'audit': return 'Auditoria';
      default: return 'Relatório';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-50 text-green-600"><CheckCircle className="h-3 w-3 mr-1" />Concluído</Badge>;
      case 'processing':
        return <Badge className="bg-blue-50 text-blue-600"><Clock className="h-3 w-3 mr-1" />Processando</Badge>;
      case 'failed':
        return <Badge className="bg-red-50 text-red-600"><AlertTriangle className="h-3 w-3 mr-1" />Falhou</Badge>;
      default:
        return <Badge variant="outline">Desconhecido</Badge>;
    }
  };

  const getFormatIcon = (format) => {
    switch (format) {
      case 'PDF': return <FileText className="h-4 w-4 text-red-500" />;
      case 'Excel': return <FileSpreadsheet className="h-4 w-4 text-green-500" />;
      case 'Image': return <FileImage className="h-4 w-4 text-blue-500" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  // Função para visualizar relatório
  const handleViewReport = (report) => {
    setSelectedReport(report);
    setShowViewModal(true);
  };

  // Função para fazer download do relatório em Excel
  const handleDownloadReport = async (report) => {
    try {
      toast.info(`Baixando relatório: ${report.name}...`);

      // Fazer requisição para o backend para gerar Excel
      const response = await fetch('/api/analytics/export/excel', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Erro ao gerar relatório');
      }

      // Obter o blob do arquivo Excel
      const blob = await response.blob();

      // Criar URL para download
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${report.name.replace(/\s+/g, '_')}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Atualizar contador de downloads
      setReports(prev => prev.map(r =>
        r.id === report.id ? { ...r, downloads: r.downloads + 1 } : r
      ));

      toast.success(`Relatório "${report.name}" baixado com sucesso!`);
    } catch (error) {
      console.error('Erro ao baixar relatório:', error);
      toast.error('Erro ao baixar relatório Excel');
    }
  };

  // Função para compartilhar relatório
  const handleShareReport = (report) => {
    // Simular compartilhamento
    if (navigator.share) {
      navigator.share({
        title: report.name,
        text: report.description,
        url: window.location.href
      });
    } else {
      // Fallback para copiar link
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link do relatório copiado para a área de transferência!');
    }
  };

  // Função para gerar novo relatório
  const handleNewReport = () => {
    setShowNewReportModal(true);
  };

  // Função para confirmar criação de novo relatório
  const handleConfirmNewReport = async () => {
    try {
      toast.info(`Gerando novo relatório: ${getTypeLabel(newReportType)}...`);

      // Simular criação de novo relatório
      const newReport = {
        id: reports.length + 1,
        name: `${getTypeLabel(newReportType)} - ${new Date().toLocaleDateString('pt-BR')}`,
        type: newReportType,
        status: 'processing',
        createdAt: new Date().toISOString(),
        generatedBy: 'Usuário',
        format: 'Excel',
        size: '0 MB',
        downloads: 0,
        description: `Relatório de ${getTypeLabel(newReportType)} gerado automaticamente`
      };

      // Adicionar à lista
      setReports(prev => [newReport, ...prev]);

      // Simular processamento
      setTimeout(() => {
        setReports(prev => prev.map(r =>
          r.id === newReport.id
            ? { ...r, status: 'completed', size: '1.5 MB' }
            : r
        ));
        toast.success('Relatório gerado com sucesso!');
      }, 3000);

      setShowNewReportModal(false);
      setNewReportType('general');

    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      toast.error('Erro ao gerar novo relatório');
    }
  };

  // Função para gerar relatório a partir de template
  const handleGenerateFromTemplate = (template) => {
    toast.info(`Gerando relatório: ${template.name}`);
    // Aqui você poderia iniciar o processo de geração do relatório
  };

  // Funções para ações rápidas
  const handleQuickAction = (type) => {
    const actions = {
      epi: 'Relatório de EPIs',
      compliance: 'Análise de Conformidade',
      confirmations: 'Confirmações Digitais',
      training: 'Relatório de Treinamentos'
    };

    toast.info(`Gerando ${actions[type]}...`);
    // Aqui você poderia iniciar a geração do relatório específico
  };

  // Filtrar relatórios
  const filteredReports = React.useMemo(() => {
    return reports.filter(report => {
      const matchesSearch = report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           report.description.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesType = filterType === 'all' || report.type === filterType;
      const matchesStatus = filterStatus === 'all' || report.status === filterStatus;
      
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [reports, searchTerm, filterType, filterStatus]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardContent className="p-6">
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Relatórios de Compliance</h1>
          <p className="text-muted-foreground mt-1">
            Geração e gerenciamento de relatórios para auditoria e compliance
          </p>
        </div>
        <Button className="flex items-center gap-2" onClick={handleNewReport}>
          <FileText className="h-4 w-4" />
          Novo Relatório
        </Button>
      </div>

      {/* Erro */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Relatórios */}
        <div className="lg:col-span-2 space-y-6">
          {/* Filtros */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                      placeholder="Buscar relatórios..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Tipos</SelectItem>
                    <SelectItem value="epi">EPIs</SelectItem>
                    <SelectItem value="compliance">Conformidade</SelectItem>
                    <SelectItem value="confirmations">Confirmações</SelectItem>
                    <SelectItem value="training">Treinamentos</SelectItem>
                    <SelectItem value="audit">Auditoria</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Status</SelectItem>
                    <SelectItem value="completed">Concluído</SelectItem>
                    <SelectItem value="processing">Processando</SelectItem>
                    <SelectItem value="failed">Falhou</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Relatórios */}
          <Card>
            <CardHeader>
              <CardTitle>Relatórios Gerados ({filteredReports.length})</CardTitle>
              <CardDescription>
                Histórico de relatórios gerados e disponíveis para download
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredReports.map((report) => (
                  <div key={report.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          {getTypeIcon(report.type)}
                          <h3 className="font-semibold">{report.name}</h3>
                          {getStatusBadge(report.status)}
                          <Badge variant="outline" className="flex items-center gap-1">
                            {getFormatIcon(report.format)}
                            {report.format}
                          </Badge>
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-3">
                          {report.description}
                        </p>
                        
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>
                            Criado em {format(new Date(report.createdAt), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                          </span>
                          <span>Por {report.generatedBy}</span>
                          {report.size && <span>{report.size}</span>}
                          <span>{report.downloads} downloads</span>
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={report.status !== 'completed'}
                          onClick={() => handleViewReport(report)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Visualizar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={report.status !== 'completed'}
                          onClick={() => handleDownloadReport(report)}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={report.status !== 'completed'}
                          onClick={() => handleShareReport(report)}
                        >
                          <Share className="h-4 w-4 mr-1" />
                          Compartilhar
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Templates e Ações Rápidas */}
        <div className="space-y-6">
          {/* Templates */}
          <Card>
            <CardHeader>
              <CardTitle>Templates Disponíveis</CardTitle>
              <CardDescription>
                Modelos pré-configurados para geração rápida
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {templates.map((template) => (
                  <div key={template.id} className="border rounded-lg p-3 hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-2 mb-2">
                      {getTypeIcon(template.type)}
                      <h4 className="font-medium text-sm">{template.name}</h4>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">
                      {template.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">
                        {template.frequency}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleGenerateFromTemplate(template)}
                      >
                        Gerar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Estatísticas */}
          <Card>
            <CardHeader>
              <CardTitle>Estatísticas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total de Relatórios</span>
                  <span className="font-medium">{reports.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Concluídos</span>
                  <span className="font-medium text-green-600">
                    {reports.filter(r => r.status === 'completed').length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Em Processamento</span>
                  <span className="font-medium text-blue-600">
                    {reports.filter(r => r.status === 'processing').length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total de Downloads</span>
                  <span className="font-medium">
                    {reports.reduce((sum, r) => sum + r.downloads, 0)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Ações Rápidas */}
          <Card>
            <CardHeader>
              <CardTitle>Ações Rápidas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleQuickAction('epi')}
                >
                  <HardHat className="h-4 w-4 mr-2" />
                  Relatório de EPIs
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleQuickAction('compliance')}
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Análise de Conformidade
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleQuickAction('confirmations')}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Confirmações Digitais
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleQuickAction('training')}
                >
                  <Users className="h-4 w-4 mr-2" />
                  Relatório de Treinamentos
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal para Novo Relatório */}
      <Dialog open={showNewReportModal} onOpenChange={setShowNewReportModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Gerar Novo Relatório</DialogTitle>
            <DialogDescription>
              Selecione o tipo de relatório que deseja gerar
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label htmlFor="report-type" className="text-sm font-medium">
                Tipo de Relatório
              </label>
              <Select value={newReportType} onValueChange={setNewReportType}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">Relatório Geral</SelectItem>
                  <SelectItem value="compliance">Análise de Conformidade</SelectItem>
                  <SelectItem value="confirmations">Confirmações Digitais</SelectItem>
                  <SelectItem value="training">Relatório de Treinamentos</SelectItem>
                  <SelectItem value="audit">Auditoria</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-muted-foreground">
              O relatório será gerado em formato Excel e estará disponível para download em alguns instantes.
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewReportModal(false)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmNewReport}>
              Gerar Relatório
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal para Visualizar Relatório */}
      <Dialog open={showViewModal} onOpenChange={setShowViewModal}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Visualizar Relatório</DialogTitle>
            <DialogDescription>
              Detalhes do relatório selecionado
            </DialogDescription>
          </DialogHeader>
          {selectedReport && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Nome</label>
                  <p className="text-sm">{selectedReport.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Tipo</label>
                  <p className="text-sm">{getTypeLabel(selectedReport.type)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Status</label>
                  <div className="text-sm">{getStatusBadge(selectedReport.status)}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Formato</label>
                  <p className="text-sm">{selectedReport.format}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Tamanho</label>
                  <p className="text-sm">{selectedReport.size}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Downloads</label>
                  <p className="text-sm">{selectedReport.downloads}</p>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Descrição</label>
                <p className="text-sm mt-1">{selectedReport.description}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Criado em</label>
                <p className="text-sm mt-1">
                  {format(new Date(selectedReport.createdAt), 'dd/MM/yyyy HH:mm', { locale: ptBR })} por {selectedReport.generatedBy}
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowViewModal(false)}>
              Fechar
            </Button>
            {selectedReport?.status === 'completed' && (
              <Button onClick={() => handleDownloadReport(selectedReport)}>
                <Download className="h-4 w-4 mr-2" />
                Baixar Relatório
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AnalyticsReports;
