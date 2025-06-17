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
import api from '@/services/api';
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
      console.log('🔄 Iniciando exportação de relatório de compliance...');
      console.log('📊 Dados do relatório:', report);
      console.log('👤 Usuário logado:', user);

      // Verificar se o usuário está logado
      if (!user) {
        toast.error('Usuário não está logado');
        return;
      }

      toast.info(`Baixando relatório: ${report.name}...`);

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Token de acesso não encontrado');
        return;
      }

      // Preparar parâmetros específicos para relatório de compliance
      const params = {
        type: report.type || 'general', // Usar o tipo do relatório
        period: 30 // Período padrão
      };

      // Adicionar unitId se selecionado
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log('📊 Parâmetros da exportação:', params);
      console.log('🌐 URL da requisição: /analytics/export/excel');

      // Fazer download do arquivo usando a mesma abordagem das outras seções
      const response = await api.get('/analytics/export/excel', {
        params,
        responseType: 'blob',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('✅ Resposta recebida:', response);
      console.log('📁 Tipo de conteúdo:', response.headers['content-type']);
      console.log('📏 Tamanho do arquivo:', response.data.size);

      // Verificar se a resposta é um blob válido
      if (!response.data || response.data.size === 0) {
        throw new Error('Arquivo vazio recebido do servidor');
      }

      // Criar URL para download
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${report.name.replace(/\s+/g, '_')}.xlsx`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      // Atualizar contador de downloads
      setReports(prev => prev.map(r =>
        r.id === report.id ? { ...r, downloads: r.downloads + 1 } : r
      ));

      console.log('✅ Download do relatório de compliance iniciado com sucesso');
      toast.success(`Relatório "${report.name}" baixado com sucesso!`);
    } catch (error) {
      console.error('❌ Erro ao exportar relatório de compliance:', error);
      console.error('❌ Detalhes do erro:', error.response?.data);
      console.error('❌ Status do erro:', error.response?.status);
      console.error('❌ Headers do erro:', error.response?.headers);

      let errorMessage = 'Erro desconhecido';

      if (error.response?.status === 403) {
        errorMessage = 'Acesso negado. Você não tem permissão para exportar relatórios.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Sessão expirada. Faça login novamente.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(`Erro ao baixar relatório Excel: ${errorMessage}`);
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
      console.log('🔄 Iniciando geração de novo relatório de compliance...');
      console.log('📊 Tipo de relatório:', newReportType);
      console.log('👤 Usuário logado:', user);

      // Verificar se o usuário está logado
      if (!user) {
        toast.error('Usuário não está logado');
        return;
      }

      toast.info(`Gerando novo relatório: ${getTypeLabel(newReportType)}...`);

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Token de acesso não encontrado');
        return;
      }

      // Preparar parâmetros específicos para o novo relatório
      const params = {
        type: newReportType,
        period: 30 // Período padrão
      };

      // Adicionar unitId se selecionado
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log('📊 Parâmetros da exportação:', params);
      console.log('🌐 URL da requisição: /analytics/export/excel');

      // Fazer download do arquivo usando a mesma abordagem das outras seções
      const response = await api.get('/analytics/export/excel', {
        params,
        responseType: 'blob',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('✅ Resposta recebida:', response);
      console.log('📁 Tipo de conteúdo:', response.headers['content-type']);
      console.log('📏 Tamanho do arquivo:', response.data.size);

      // Verificar se a resposta é um blob válido
      if (!response.data || response.data.size === 0) {
        throw new Error('Arquivo vazio recebido do servidor');
      }

      // Criar URL para download
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${getTypeLabel(newReportType).replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      // Criar registro do relatório gerado para a lista
      const newReport = {
        id: reports.length + 1,
        name: `${getTypeLabel(newReportType)} - ${new Date().toLocaleDateString('pt-BR')}`,
        type: newReportType,
        status: 'completed',
        createdAt: new Date().toISOString(),
        generatedBy: user.name || 'Usuário',
        format: 'Excel',
        size: '1.5 MB',
        downloads: 1,
        description: `Relatório de ${getTypeLabel(newReportType)} gerado automaticamente`
      };

      // Adicionar à lista
      setReports(prev => [newReport, ...prev]);

      setShowNewReportModal(false);
      setNewReportType('general');

      console.log('✅ Download do novo relatório iniciado com sucesso');
      toast.success('Relatório gerado e baixado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao gerar novo relatório:', error);
      console.error('❌ Detalhes do erro:', error.response?.data);
      console.error('❌ Status do erro:', error.response?.status);
      console.error('❌ Headers do erro:', error.response?.headers);

      let errorMessage = 'Erro desconhecido';

      if (error.response?.status === 403) {
        errorMessage = 'Acesso negado. Você não tem permissão para gerar relatórios.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Sessão expirada. Faça login novamente.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(`Erro ao gerar novo relatório: ${errorMessage}`);
    }
  };

  // Função para gerar relatório a partir de template
  const handleGenerateFromTemplate = async (template) => {
    try {
      console.log('🔄 Iniciando geração de relatório a partir de template...');
      console.log('📊 Template:', template);
      console.log('👤 Usuário logado:', user);

      // Verificar se o usuário está logado
      if (!user) {
        toast.error('Usuário não está logado');
        return;
      }

      toast.info(`Gerando relatório: ${template.name}...`);

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Token de acesso não encontrado');
        return;
      }

      // Preparar parâmetros específicos para o template
      const params = {
        type: template.type,
        period: 30 // Período padrão
      };

      // Adicionar unitId se selecionado
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log('📊 Parâmetros da exportação:', params);
      console.log('🌐 URL da requisição: /analytics/export/excel');

      // Fazer download do arquivo usando a mesma abordagem das outras seções
      const response = await api.get('/analytics/export/excel', {
        params,
        responseType: 'blob',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('✅ Resposta recebida:', response);
      console.log('📁 Tipo de conteúdo:', response.headers['content-type']);
      console.log('📏 Tamanho do arquivo:', response.data.size);

      // Verificar se a resposta é um blob válido
      if (!response.data || response.data.size === 0) {
        throw new Error('Arquivo vazio recebido do servidor');
      }

      // Criar URL para download
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${template.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      // Criar registro do relatório gerado para a lista
      const newReport = {
        id: reports.length + 1,
        name: `${template.name} - ${new Date().toLocaleDateString('pt-BR')}`,
        type: template.type,
        status: 'completed',
        createdAt: new Date().toISOString(),
        generatedBy: user.name || 'Usuário',
        format: 'Excel',
        size: '1.5 MB',
        downloads: 1,
        description: template.description
      };

      // Adicionar à lista
      setReports(prev => [newReport, ...prev]);

      console.log('✅ Download do relatório de template iniciado com sucesso');
      toast.success(`Relatório "${template.name}" gerado e baixado com sucesso!`);
    } catch (error) {
      console.error('❌ Erro ao gerar relatório de template:', error);
      console.error('❌ Detalhes do erro:', error.response?.data);
      console.error('❌ Status do erro:', error.response?.status);
      console.error('❌ Headers do erro:', error.response?.headers);

      let errorMessage = 'Erro desconhecido';

      if (error.response?.status === 403) {
        errorMessage = 'Acesso negado. Você não tem permissão para gerar relatórios.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Sessão expirada. Faça login novamente.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(`Erro ao gerar relatório de template: ${errorMessage}`);
    }
  };

  // Funções para ações rápidas
  const handleQuickAction = async (type) => {
    try {
      const actions = {
        epi: 'Relatório de EPIs',
        compliance: 'Análise de Conformidade',
        confirmations: 'Confirmações Digitais',
        training: 'Relatório de Treinamentos'
      };

      console.log('🔄 Iniciando ação rápida de relatório...');
      console.log('📊 Tipo de ação:', type);
      console.log('👤 Usuário logado:', user);

      // Verificar se o usuário está logado
      if (!user) {
        toast.error('Usuário não está logado');
        return;
      }

      toast.info(`Gerando ${actions[type]}...`);

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Token de acesso não encontrado');
        return;
      }

      // Preparar parâmetros específicos para a ação rápida
      const params = {
        type: type,
        period: 30 // Período padrão
      };

      // Adicionar unitId se selecionado
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log('📊 Parâmetros da exportação:', params);
      console.log('🌐 URL da requisição: /analytics/export/excel');

      // Fazer download do arquivo usando a mesma abordagem das outras seções
      const response = await api.get('/analytics/export/excel', {
        params,
        responseType: 'blob',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('✅ Resposta recebida:', response);
      console.log('📁 Tipo de conteúdo:', response.headers['content-type']);
      console.log('📏 Tamanho do arquivo:', response.data.size);

      // Verificar se a resposta é um blob válido
      if (!response.data || response.data.size === 0) {
        throw new Error('Arquivo vazio recebido do servidor');
      }

      // Criar URL para download
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${actions[type].replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      // Criar registro do relatório gerado para a lista
      const newReport = {
        id: reports.length + 1,
        name: `${actions[type]} - ${new Date().toLocaleDateString('pt-BR')}`,
        type: type,
        status: 'completed',
        createdAt: new Date().toISOString(),
        generatedBy: user.name || 'Usuário',
        format: 'Excel',
        size: '1.5 MB',
        downloads: 1,
        description: `${actions[type]} gerado via ação rápida`
      };

      // Adicionar à lista
      setReports(prev => [newReport, ...prev]);

      console.log('✅ Download da ação rápida iniciado com sucesso');
      toast.success(`${actions[type]} gerado e baixado com sucesso!`);
    } catch (error) {
      console.error('❌ Erro ao executar ação rápida:', error);
      console.error('❌ Detalhes do erro:', error.response?.data);
      console.error('❌ Status do erro:', error.response?.status);
      console.error('❌ Headers do erro:', error.response?.headers);

      let errorMessage = 'Erro desconhecido';

      if (error.response?.status === 403) {
        errorMessage = 'Acesso negado. Você não tem permissão para gerar relatórios.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Sessão expirada. Faça login novamente.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }

      const actions = {
        epi: 'Relatório de EPIs',
        compliance: 'Análise de Conformidade',
        confirmations: 'Confirmações Digitais',
        training: 'Relatório de Treinamentos'
      };

      toast.error(`Erro ao gerar ${actions[type]}: ${errorMessage}`);
    }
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
    <div className="space-y-8">
      {/* Header - Design Minimalista */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Relatórios de Compliance
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {reports.length} {reports.length === 1 ? 'relatório disponível' : 'relatórios disponíveis'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Geração e gerenciamento de relatórios para auditoria e compliance
            </p>
          </div>

          <Button className="w-full lg:w-auto flex items-center gap-2 font-medium" onClick={handleNewReport}>
            <FileText className="h-4 w-4" />
            Novo Relatório
          </Button>
        </div>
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
          {/* Filtros - Design Minimalista */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Input
                    placeholder="Buscar relatórios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="font-medium"
                  />
                </div>

                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-full sm:w-48 font-medium">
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
                  <SelectTrigger className="w-full sm:w-48 font-medium">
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

          {/* Relatórios - Design Minimalista */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">Relatórios Gerados ({filteredReports.length})</CardTitle>
              <CardDescription className="text-muted-foreground">
                Histórico de relatórios gerados e disponíveis para download
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-4">
                {filteredReports.map((report) => (
                  <div key={report.id} className="border border-border/50 rounded-xl p-4 lg:p-6 hover:shadow-sm transition-all duration-200">
                    <div className="space-y-4">
                      {/* Header com título e badges */}
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2 flex-wrap">
                            {getTypeIcon(report.type)}
                            <h3 className="font-semibold text-foreground truncate">{report.name}</h3>
                            {getStatusBadge(report.status)}
                          </div>
                          <div className="flex items-center gap-2 mb-3">
                            <Badge variant="outline" className="flex items-center gap-1 font-medium">
                              {getFormatIcon(report.format)}
                              {report.format}
                            </Badge>
                          </div>
                        </div>

                        {/* Botões de ação - Responsivos */}
                        <div className="flex flex-col sm:flex-row gap-2 sm:shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={report.status !== 'completed'}
                            onClick={() => handleViewReport(report)}
                            className="font-medium w-full sm:w-auto"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Visualizar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={report.status !== 'completed'}
                            onClick={() => handleDownloadReport(report)}
                            className="font-medium w-full sm:w-auto"
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={report.status !== 'completed'}
                            onClick={() => handleShareReport(report)}
                            className="font-medium w-full sm:w-auto"
                          >
                            <Share className="h-4 w-4 mr-1" />
                            Compartilhar
                          </Button>
                        </div>
                      </div>

                      {/* Descrição */}
                      <p className="text-sm font-medium text-muted-foreground">
                        {report.description}
                      </p>

                      {/* Informações adicionais */}
                      <div className="flex flex-wrap items-center gap-3 text-xs bg-muted/20 p-3 rounded-lg">
                        <span className="font-medium text-foreground">
                          Criado em {format(new Date(report.createdAt), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                        </span>
                        <span className="font-medium text-foreground">Por {report.generatedBy}</span>
                        {report.size && <span className="font-medium text-foreground">{report.size}</span>}
                        <span className="font-medium text-foreground">{report.downloads} downloads</span>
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
          {/* Templates - Design Minimalista */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">Templates Disponíveis</CardTitle>
              <CardDescription className="text-muted-foreground">
                Modelos pré-configurados para geração rápida
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                {templates.map((template) => (
                  <div key={template.id} className="border border-border/50 rounded-xl p-4 hover:shadow-sm transition-all duration-200">
                    <div className="flex items-center gap-2 mb-2">
                      {getTypeIcon(template.type)}
                      <h4 className="font-semibold text-sm text-foreground">{template.name}</h4>
                    </div>
                    <p className="text-xs font-medium text-muted-foreground mb-3">
                      {template.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs font-medium">
                        {template.frequency}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleGenerateFromTemplate(template)}
                        className="font-medium"
                      >
                        Gerar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Estatísticas - Design Minimalista */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">Estatísticas</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                  <span className="text-sm font-medium text-muted-foreground">Total de Relatórios</span>
                  <span className="font-semibold text-foreground">{reports.length}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-primary/5 rounded-lg">
                  <span className="text-sm font-medium text-muted-foreground">Concluídos</span>
                  <span className="font-semibold text-primary">
                    {reports.filter(r => r.status === 'completed').length}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                  <span className="text-sm font-medium text-muted-foreground">Em Processamento</span>
                  <span className="font-semibold text-foreground">
                    {reports.filter(r => r.status === 'processing').length}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                  <span className="text-sm font-medium text-muted-foreground">Total de Downloads</span>
                  <span className="font-semibold text-foreground">
                    {reports.reduce((sum, r) => sum + r.downloads, 0)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Ações Rápidas - Design Minimalista */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">Ações Rápidas</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start font-medium"
                  onClick={() => handleQuickAction('epi')}
                >
                  <HardHat className="h-4 w-4 mr-2" />
                  Relatório de EPIs
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start font-medium"
                  onClick={() => handleQuickAction('compliance')}
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Análise de Conformidade
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start font-medium"
                  onClick={() => handleQuickAction('confirmations')}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Confirmações Digitais
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start font-medium"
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
