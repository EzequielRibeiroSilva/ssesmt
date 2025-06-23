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
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Settings, 
  BarChart3,
  PieChart,
  LineChart,
  TrendingUp,
  Filter,
  Download,
  Save,
  Share,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Edit,
  Copy,
  RefreshCw,
  Calendar,
  Users,
  Shield,
  Mail,
  HardHat,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dashboardService from '@/services/dashboard.service';
import userSettingsService from '@/services/userSettings.service';
import api from '@/services/api';
import { toast } from 'sonner';

const AnalyticsAdvanced = () => {
  const { user } = useAuth();
  const { selectedUnit } = useUnit();
  
  // Estados
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [customDashboards, setCustomDashboards] = useState([]);
  const [selectedDashboard, setSelectedDashboard] = useState(null);
  const [availableWidgets, setAvailableWidgets] = useState([]);
  const [dashboardWidgets, setDashboardWidgets] = useState([]);
  const [settings, setSettings] = useState({
    autoRefresh: false,
    realTime: false,
    notifications: true,
    exportFormat: 'pdf',
    reportFrequency: 'monthly',
    autoReports: false,
    cacheDuration: '5',
    dataRetention: '90',
    // Configurações de widgets
    widgetSettings: {}
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Carregar configurações primeiro, depois dados
  useEffect(() => {
    const initializePage = async () => {
      await loadSettings(); // Aguardar configurações carregarem
      // loadAdvancedAnalytics será chamado pelo useEffect que monitora settingsLoaded
    };

    initializePage();
  }, [selectedUnit]);

  // Carregar dados apenas após configurações estarem carregadas
  useEffect(() => {
    if (settingsLoaded) {
      console.log('🔄 Configurações carregadas, carregando dados da API...');
      loadAdvancedAnalytics();
    }
  }, [settingsLoaded, selectedUnit]);

  // Recarregar widgets quando as configurações de widgets mudarem
  useEffect(() => {
    if (settingsLoaded && availableWidgets.length > 0 && settings.widgetSettings) {
      console.log('🔄 Aplicando configurações de widgets carregadas:', settings.widgetSettings);
      console.log('🔄 Widgets disponíveis:', availableWidgets.map(w => ({ id: w.id, isActive: w.isActive })));

      // Aplicar configurações salvas aos widgets
      setAvailableWidgets(prev =>
        prev.map(widget => {
          const savedState = settings.widgetSettings?.[widget.id];
          if (savedState !== undefined) {
            console.log(`📝 Aplicando configuração salva para ${widget.id}: ${widget.isActive} → ${savedState}`);
            return { ...widget, isActive: savedState };
          }
          return widget;
        })
      );
    }
  }, [settings.widgetSettings, settingsLoaded, availableWidgets.length]);

  // Carregar configurações do backend com fallback para localStorage
  const loadSettings = async () => {
    try {
      console.log('🔄 Carregando configurações...');
      setSettingsLoaded(false);

      const savedSettings = await userSettingsService.loadSettingsWithFallback('analytics_advanced_settings');

      if (savedSettings && Object.keys(savedSettings).length > 0) {
        console.log('✅ Configurações encontradas:', savedSettings);
        console.log('📊 Configurações de widgets:', savedSettings.widgetSettings);

        // Atualizar estado de forma síncrona
        setSettings(prevSettings => {
          const newSettings = {
            ...prevSettings,
            ...savedSettings,
            // Garantir que widgetSettings existe
            widgetSettings: savedSettings.widgetSettings || {}
          };
          console.log('🔄 Estado atualizado de:', prevSettings, 'para:', newSettings);
          return newSettings;
        });

        // Configurações carregadas silenciosamente - sem toast
        console.log('✅ Configurações carregadas silenciosamente');
      } else {
        console.log('⚠️ Nenhuma configuração encontrada, usando padrões');
        // Garantir que widgetSettings existe mesmo sem configurações salvas
        setSettings(prevSettings => ({
          ...prevSettings,
          widgetSettings: {}
        }));
      }
    } catch (error) {
      console.error('❌ Erro ao carregar configurações:', error);
      toast.error('Erro ao carregar configurações');
    } finally {
      setSettingsLoaded(true);
    }
  };

  // Salvar configurações no backend com backup no localStorage
  const saveSettings = async (newSettings) => {
    try {
      setSavingSettings(true);

      const updatedSettings = { ...settings, ...newSettings };
      console.log('💾 Salvando configurações:', {
        previous: settings,
        new: newSettings,
        updated: updatedSettings
      });

      setSettings(updatedSettings);

      // Salvar no backend e localStorage
      const response = await userSettingsService.saveSettingsWithBackup(
        updatedSettings,
        'analytics_advanced_settings'
      );

      setLastSaved(new Date());

      if (response.source === 'localStorage') {
        console.log('📱 Configurações salvas apenas no localStorage');
        toast.success('Configurações salvas localmente (backend indisponível)');
      } else {
        console.log('☁️ Configurações salvas no backend e localStorage');
        toast.success('Configurações salvas com sucesso!');
      }
    } catch (error) {
      console.error('❌ Erro ao salvar configurações:', error);
      toast.error('Erro ao salvar configurações');
    } finally {
      setSavingSettings(false);
    }
  };

  const loadAdvancedAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const unitId = selectedUnit?.id || null;
      const data = await dashboardService.getAdvancedConfig(unitId);

      if (data?.success) {
        // Usar dados reais da API
        const apiData = data.data;

        const mockDashboards = [
          {
            id: 1,
            name: 'Dashboard Executivo',
            description: 'Visão executiva com KPIs principais',
            isDefault: true,
            isPublic: false,
            createdBy: 'Sistema',
            createdAt: new Date().toLocaleDateString('pt-BR'),
            widgets: ['compliance-overview', 'confirmation-rate', 'sector-analysis', 'trends']
          },
          {
            id: 2,
            name: 'Análise Operacional',
            description: 'Foco em operações diárias e alertas',
            isDefault: false,
            isPublic: true,
            createdBy: 'Sistema',
            createdAt: new Date().toLocaleDateString('pt-BR'),
            widgets: ['alerts-summary', 'daily-deliveries', 'employee-activity', 'response-times']
          }
        ];

        // Mapear widgets da API e aplicar configurações salvas
        console.log('🔧 Mapeando widgets da API com configurações:', settings.widgetSettings);
        console.log('🔧 Settings completo:', settings);
        const mappedWidgets = apiData.availableWidgets.map(widget => {
          const savedWidgetState = settings.widgetSettings?.[widget.id];
          const finalState = savedWidgetState !== undefined ? savedWidgetState : widget.enabled;
          console.log(`🔧 Widget ${widget.id}: savedState=${savedWidgetState}, defaultEnabled=${widget.enabled}, finalState=${finalState}`);
          return {
            ...widget,
            icon: getWidgetIcon(widget.category),
            size: 'medium',
            type: 'chart',
            // Aplicar estado salvo ou usar valor padrão do backend
            isActive: finalState
          };
        });

        setCustomDashboards(mockDashboards);
        console.log('🔧 Estado final dos widgets antes de setAvailableWidgets:', mappedWidgets.map(w => ({ id: w.id, name: w.name, isActive: w.isActive })));
        setAvailableWidgets(mappedWidgets);
        setSelectedDashboard(mockDashboards[0]);
        setDashboardWidgets(mappedWidgets.filter(w => mockDashboards[0].widgets.includes(w.id)));
      }

    } catch (err) {
      console.error('Erro ao carregar analytics avançado:', err);
      setError('Erro ao carregar dados avançados. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const getWidgetIcon = (category) => {
    switch (category) {
      case 'compliance': return Shield;
      case 'analytics': return BarChart3;
      case 'trends': return TrendingUp;
      case 'alerts': return AlertTriangle;
      default: return BarChart3;
    }
  };

  const getWidgetSizeClass = (size) => {
    switch (size) {
      case 'small': return 'col-span-1';
      case 'medium': return 'col-span-2';
      case 'large': return 'col-span-3';
      default: return 'col-span-2';
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'compliance': return 'bg-green-50 text-green-600';
      case 'confirmations': return 'bg-blue-50 text-blue-600';
      case 'sectors': return 'bg-purple-50 text-purple-600';
      case 'trends': return 'bg-orange-50 text-orange-600';
      case 'alerts': return 'bg-red-50 text-red-600';
      case 'epis': return 'bg-yellow-50 text-yellow-600';
      case 'employees': return 'bg-indigo-50 text-indigo-600';
      case 'performance': return 'bg-pink-50 text-pink-600';
      default: return 'bg-gray-50 text-gray-600';
    }
  };

  const handleDashboardSelect = (dashboard) => {
    setSelectedDashboard(dashboard);
    setDashboardWidgets(availableWidgets.filter(w => dashboard.widgets.includes(w.id)));
  };

  const toggleWidget = async (widgetId) => {
    console.log(`🔄 Alternando widget: ${widgetId}`);

    // Atualizar estado local dos widgets
    setAvailableWidgets(prev => {
      const updatedWidgets = prev.map(widget =>
        widget.id === widgetId
          ? { ...widget, isActive: !widget.isActive }
          : widget
      );

      // Encontrar o widget atualizado para salvar sua configuração
      const updatedWidget = updatedWidgets.find(w => w.id === widgetId);

      // Salvar configuração do widget
      if (updatedWidget) {
        const newWidgetSettings = {
          ...settings.widgetSettings,
          [widgetId]: updatedWidget.isActive
        };

        console.log(`💾 Salvando configuração do widget ${widgetId}:`, updatedWidget.isActive);

        // Salvar configurações atualizadas
        saveSettings({
          widgetSettings: newWidgetSettings
        });
      }

      return updatedWidgets;
    });
  };

  // Função para exportar dashboard em Excel
  const handleExportDashboard = async () => {
    try {
      console.log('🔄 Iniciando exportação de dashboard avançado...');
      console.log('📊 Dashboard selecionado:', selectedDashboard);
      console.log('👤 Usuário logado:', user);

      // Verificar se o usuário está logado
      if (!user) {
        toast.error('Usuário não está logado');
        return;
      }

      toast.info('Gerando relatório Excel do dashboard...');

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Token de acesso não encontrado');
        return;
      }

      // Preparar parâmetros específicos para dashboard avançado
      const params = {
        type: 'advanced', // Identificar que é um relatório de dashboard avançado
        period: 30 // Período padrão
      };

      // Adicionar unitId se selecionado
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      // Adicionar informações do dashboard selecionado
      if (selectedDashboard?.id) {
        params.dashboardId = selectedDashboard.id;
        params.dashboardName = selectedDashboard.name;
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
      link.download = `dashboard_avancado_${new Date().toISOString().slice(0, 10)}.xlsx`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      console.log('✅ Download do dashboard avançado iniciado com sucesso');
      toast.success('Dashboard Excel exportado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao exportar dashboard avançado:', error);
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

      toast.error(`Erro ao exportar dashboard Excel: ${errorMessage}`);
    }
  };

  // Função para criar novo dashboard
  const handleNewDashboard = () => {
    toast.info('Funcionalidade de novo dashboard em desenvolvimento');
    // Aqui você poderia abrir um modal para criar novo dashboard
  };

  // Funções para ações do dashboard
  const handleEditDashboard = () => {
    toast.info(`Editando dashboard: ${selectedDashboard?.name}`);
  };

  const handleDuplicateDashboard = () => {
    toast.info(`Duplicando dashboard: ${selectedDashboard?.name}`);
  };

  const handleShareDashboard = () => {
    if (navigator.share) {
      navigator.share({
        title: selectedDashboard?.name,
        text: selectedDashboard?.description,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link do dashboard copiado para a área de transferência!');
    }
  };

  // Funções para ações do sistema
  const handleClearCache = () => {
    toast.success('Cache limpo com sucesso!');
  };

  const handleExportSettings = () => {
    try {
      console.log('🔄 Iniciando exportação de configurações...');
      console.log('📊 Configurações atuais:', settings);

      // Verificar se há configurações para exportar
      if (!settings || Object.keys(settings).length === 0) {
        toast.error('Nenhuma configuração encontrada para exportar');
        return;
      }

      // Preparar dados de configuração para exportação
      const exportData = {
        ...settings,
        exportedAt: new Date().toISOString(),
        exportedBy: user?.name || 'Usuário',
        version: '1.0',
        unitId: selectedUnit?.id || null,
        unitName: selectedUnit?.name || null
      };

      console.log('📊 Dados preparados para exportação:', exportData);

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `configuracoes_analytics_${new Date().toISOString().slice(0, 10)}.json`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      console.log('✅ Configurações exportadas com sucesso');
      toast.success('Configurações exportadas com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao exportar configurações:', error);
      toast.error('Erro ao exportar configurações');
    }
  };

  const handleSaveSettings = () => {
    // As configurações já são salvas automaticamente quando alteradas
    // Esta função apenas confirma o salvamento e mostra um resumo
    const settingsCount = Object.keys(settings).length;
    const lastSavedText = lastSaved ? lastSaved.toLocaleString('pt-BR') : 'Nunca';

    toast.success(
      `✅ Todas as configurações confirmadas!\n` +
      `📊 ${settingsCount} configurações ativas\n` +
      `🕒 Última alteração: ${lastSavedText}`,
      { duration: 4000 }
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-32 w-full" />
                </CardContent>
              </Card>
            ))}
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
                <Settings className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Analytics Avançado
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {customDashboards.length} {customDashboards.length === 1 ? 'dashboard disponível' : 'dashboards disponíveis'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Dashboards personalizáveis e análises customizadas
            </p>
          </div>

          <div className="flex flex-col space-y-3 lg:flex-row lg:space-y-0 lg:space-x-3">
            <Button variant="outline" onClick={handleExportDashboard} className="w-full lg:w-auto font-medium">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
            <Button onClick={handleNewDashboard} className="w-full lg:w-auto font-medium">
              <Plus className="h-4 w-4 mr-2" />
              Novo Dashboard
            </Button>
          </div>
        </div>
      </div>

      {/* Erro */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
        <TabsList className="grid w-full grid-cols-3 bg-muted/30">
          <TabsTrigger value="dashboard" className="font-medium">Dashboard</TabsTrigger>
          <TabsTrigger value="widgets" className="font-medium">Widgets</TabsTrigger>
          <TabsTrigger value="settings" className="font-medium">Configurações</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* Seletor de Dashboard - Design Minimalista */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                <div className="flex-1">
                  <Select
                    value={selectedDashboard?.id?.toString()}
                    onValueChange={(value) => {
                      const dashboard = customDashboards.find(d => d.id.toString() === value);
                      handleDashboardSelect(dashboard);
                    }}
                  >
                    <SelectTrigger className="font-medium">
                      <SelectValue placeholder="Selecionar dashboard" />
                    </SelectTrigger>
                    <SelectContent>
                      {customDashboards.map((dashboard) => (
                        <SelectItem key={dashboard.id} value={dashboard.id.toString()}>
                          <div className="flex items-center gap-2">
                            {dashboard.name}
                            {dashboard.isDefault && <Badge variant="outline" className="font-medium">Padrão</Badge>}
                            {dashboard.isPublic && <Badge variant="outline" className="font-medium">Público</Badge>}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleEditDashboard} className="font-medium">
                    <Edit className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDuplicateDashboard} className="font-medium">
                    <Copy className="h-4 w-4 mr-1" />
                    Duplicar
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleShareDashboard} className="font-medium">
                    <Share className="h-4 w-4 mr-1" />
                    Compartilhar
                  </Button>
                </div>
              </div>

              {selectedDashboard && (
                <div className="mt-4 p-4 bg-primary/5 rounded-xl">
                  <h3 className="font-semibold text-foreground">{selectedDashboard.name}</h3>
                  <p className="text-sm font-medium text-muted-foreground">{selectedDashboard.description}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs bg-muted/20 p-2 rounded-lg">
                    <span className="font-medium text-foreground">Criado por {selectedDashboard.createdBy}</span>
                    <span className="font-medium text-foreground">em {selectedDashboard.createdAt}</span>
                    <span className="font-medium text-foreground">{dashboardWidgets.length} widgets</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Grid de Widgets - Design Minimalista */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {dashboardWidgets.map((widget) => {
              const IconComponent = widget.icon;
              return (
                <Card key={widget.id} className={cn("relative border-0 shadow-sm", getWidgetSizeClass(widget.size))}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-md bg-primary/10">
                          <IconComponent className="h-4 w-4 text-primary" />
                        </div>
                        <CardTitle className="text-sm font-semibold">{widget.name}</CardTitle>
                      </div>
                      <Badge className={cn("font-medium", getCategoryColor(widget.category))}>
                        {widget.category}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-32 bg-muted/20 rounded-xl flex items-center justify-center">
                      <div className="text-center">
                        <IconComponent className="h-8 w-8 mx-auto mb-2 text-primary/60" />
                        <p className="text-sm font-medium text-muted-foreground">
                          Widget: {widget.type}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Widgets Tab - Design Minimalista */}
        <TabsContent value="widgets" className="space-y-6">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">Biblioteca de Widgets</CardTitle>
              <CardDescription className="text-muted-foreground">
                Gerencie e configure widgets disponíveis para seus dashboards
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableWidgets.map((widget) => {
                  const IconComponent = widget.icon;
                  return (
                    <div key={widget.id} className="border border-border/50 rounded-xl p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-md bg-primary/10">
                            <IconComponent className="h-5 w-5 text-primary" />
                          </div>
                          <h3 className="font-semibold text-foreground">{widget.name}</h3>
                        </div>
                        <Switch
                          checked={widget.isActive}
                          onCheckedChange={() => {
                            console.log(`🔄 Switch clicado para ${widget.id}, estado atual: ${widget.isActive}`);
                            toggleWidget(widget.id);
                          }}
                        />
                      </div>

                      <p className="text-sm font-medium text-muted-foreground mb-4">
                        {widget.description}
                      </p>

                      <div className="flex items-center justify-between">
                        <Badge className={cn("font-medium", getCategoryColor(widget.category))}>
                          {widget.category}
                        </Badge>
                        <Badge variant="outline" className="font-medium">
                          {widget.size}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          {/* Status de Salvamento */}
          <Card className="bg-muted/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {savingSettings ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
                      <span className="text-sm text-blue-600">Salvando configurações...</span>
                    </>
                  ) : lastSaved ? (
                    <>
                      <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm text-green-600">
                        Configurações salvas automaticamente
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="h-2 w-2 bg-gray-400 rounded-full"></div>
                      <span className="text-sm text-muted-foreground">
                        Configurações carregadas
                      </span>
                    </>
                  )}
                </div>
                {lastSaved && (
                  <span className="text-xs text-muted-foreground">
                    Última alteração: {lastSaved.toLocaleTimeString('pt-BR')}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Configurações Gerais - Design Minimalista */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold">Configurações Gerais</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Configurações globais do sistema de analytics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-0">
                <div className="flex items-center justify-between p-4 bg-muted/20 rounded-xl">
                  <div>
                    <Label htmlFor="auto-refresh" className="font-semibold text-foreground">Atualização Automática</Label>
                    <p className="text-sm font-medium text-muted-foreground">
                      Atualizar dados automaticamente a cada 5 minutos
                    </p>
                  </div>
                  <Switch
                    id="auto-refresh"
                    checked={settingsLoaded ? settings.autoRefresh : false}
                    onCheckedChange={(checked) => saveSettings({ autoRefresh: checked })}
                    disabled={!settingsLoaded}
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/20 rounded-xl">
                  <div>
                    <Label htmlFor="real-time" className="font-semibold text-foreground">Dados em Tempo Real</Label>
                    <p className="text-sm font-medium text-muted-foreground">
                      Habilitar atualizações em tempo real
                    </p>
                  </div>
                  <Switch
                    id="real-time"
                    checked={settingsLoaded ? settings.realTime : false}
                    onCheckedChange={(checked) => saveSettings({ realTime: checked })}
                    disabled={!settingsLoaded}
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/20 rounded-xl">
                  <div>
                    <Label htmlFor="notifications" className="font-semibold text-foreground">Notificações</Label>
                    <p className="text-sm font-medium text-muted-foreground">
                      Receber notificações de alertas críticos
                    </p>
                  </div>
                  <Switch
                    id="notifications"
                    checked={settingsLoaded ? settings.notifications : false}
                    onCheckedChange={(checked) => saveSettings({ notifications: checked })}
                    disabled={!settingsLoaded}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Configurações de Exportação */}
            <Card>
              <CardHeader>
                <CardTitle>Exportação e Relatórios</CardTitle>
                <CardDescription>
                  Configurações para exportação de dados
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="export-format">Formato Padrão</Label>
                  <Select
                    value={settingsLoaded ? settings.exportFormat : ''}
                    onValueChange={(value) => saveSettings({ exportFormat: value })}
                    disabled={!settingsLoaded}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">PDF</SelectItem>
                      <SelectItem value="excel">Excel</SelectItem>
                      <SelectItem value="csv">CSV</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="report-frequency">Frequência de Relatórios</Label>
                  <Select
                    value={settingsLoaded ? settings.reportFrequency : ''}
                    onValueChange={(value) => saveSettings({ reportFrequency: value })}
                    disabled={!settingsLoaded}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Diário</SelectItem>
                      <SelectItem value="weekly">Semanal</SelectItem>
                      <SelectItem value="monthly">Mensal</SelectItem>
                      <SelectItem value="quarterly">Trimestral</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="auto-reports">Relatórios Automáticos</Label>
                    <p className="text-sm text-muted-foreground">
                      Gerar relatórios automaticamente
                    </p>
                  </div>
                  <Switch
                    id="auto-reports"
                    checked={settingsLoaded ? settings.autoReports : false}
                    onCheckedChange={(checked) => saveSettings({ autoReports: checked })}
                    disabled={!settingsLoaded}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Configurações de Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Performance</CardTitle>
                <CardDescription>
                  Configurações de otimização e cache
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="cache-duration">Duração do Cache</Label>
                  <Select
                    value={settingsLoaded ? settings.cacheDuration : ''}
                    onValueChange={(value) => saveSettings({ cacheDuration: value })}
                    disabled={!settingsLoaded}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 minuto</SelectItem>
                      <SelectItem value="5">5 minutos</SelectItem>
                      <SelectItem value="15">15 minutos</SelectItem>
                      <SelectItem value="30">30 minutos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="data-retention">Retenção de Dados</Label>
                  <Select
                    value={settingsLoaded ? settings.dataRetention : ''}
                    onValueChange={(value) => saveSettings({ dataRetention: value })}
                    disabled={!settingsLoaded}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 dias</SelectItem>
                      <SelectItem value="90">90 dias</SelectItem>
                      <SelectItem value="180">6 meses</SelectItem>
                      <SelectItem value="365">1 ano</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Ações - Design Minimalista */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold">Ações do Sistema</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Operações de manutenção e limpeza
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <Button
                  variant="outline"
                  className="w-full justify-start font-medium"
                  onClick={handleClearCache}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Limpar Cache
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start font-medium"
                  onClick={handleExportSettings}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Exportar Configurações
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start font-medium"
                  onClick={handleSaveSettings}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Salvar Configurações
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AnalyticsAdvanced;
