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

  // Carregar dados
  useEffect(() => {
    loadAdvancedAnalytics();
  }, [selectedUnit]);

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

        // Mapear widgets da API
        const mappedWidgets = apiData.availableWidgets.map(widget => ({
          ...widget,
          icon: getWidgetIcon(widget.category),
          size: 'medium',
          type: 'chart'
        }));

        setCustomDashboards(mockDashboards);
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

  const toggleWidget = (widgetId) => {
    setAvailableWidgets(prev => 
      prev.map(widget => 
        widget.id === widgetId 
          ? { ...widget, isActive: !widget.isActive }
          : widget
      )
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
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Analytics Avançado</h1>
          <p className="text-muted-foreground mt-1">
            Dashboards personalizáveis e análises customizadas
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Novo Dashboard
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="widgets">Widgets</TabsTrigger>
          <TabsTrigger value="settings">Configurações</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* Seletor de Dashboard */}
          <Card>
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
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar dashboard" />
                    </SelectTrigger>
                    <SelectContent>
                      {customDashboards.map((dashboard) => (
                        <SelectItem key={dashboard.id} value={dashboard.id.toString()}>
                          <div className="flex items-center gap-2">
                            {dashboard.name}
                            {dashboard.isDefault && <Badge variant="outline">Padrão</Badge>}
                            {dashboard.isPublic && <Badge variant="outline">Público</Badge>}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Edit className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button variant="outline" size="sm">
                    <Copy className="h-4 w-4 mr-1" />
                    Duplicar
                  </Button>
                  <Button variant="outline" size="sm">
                    <Share className="h-4 w-4 mr-1" />
                    Compartilhar
                  </Button>
                </div>
              </div>
              
              {selectedDashboard && (
                <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                  <h3 className="font-medium">{selectedDashboard.name}</h3>
                  <p className="text-sm text-muted-foreground">{selectedDashboard.description}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                    <span>Criado por {selectedDashboard.createdBy}</span>
                    <span>em {selectedDashboard.createdAt}</span>
                    <span>{dashboardWidgets.length} widgets</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Grid de Widgets */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {dashboardWidgets.map((widget) => {
              const IconComponent = widget.icon;
              return (
                <Card key={widget.id} className={cn("relative", getWidgetSizeClass(widget.size))}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <IconComponent className="h-4 w-4" />
                        <CardTitle className="text-sm">{widget.name}</CardTitle>
                      </div>
                      <Badge className={getCategoryColor(widget.category)}>
                        {widget.category}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-32 bg-muted/30 rounded-lg flex items-center justify-center">
                      <div className="text-center">
                        <IconComponent className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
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

        {/* Widgets Tab */}
        <TabsContent value="widgets" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Biblioteca de Widgets</CardTitle>
              <CardDescription>
                Gerencie e configure widgets disponíveis para seus dashboards
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableWidgets.map((widget) => {
                  const IconComponent = widget.icon;
                  return (
                    <div key={widget.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <IconComponent className="h-5 w-5" />
                          <h3 className="font-medium">{widget.name}</h3>
                        </div>
                        <Switch
                          checked={widget.isActive}
                          onCheckedChange={() => toggleWidget(widget.id)}
                        />
                      </div>
                      
                      <p className="text-sm text-muted-foreground mb-3">
                        {widget.description}
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <Badge className={getCategoryColor(widget.category)}>
                          {widget.category}
                        </Badge>
                        <Badge variant="outline">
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Configurações Gerais */}
            <Card>
              <CardHeader>
                <CardTitle>Configurações Gerais</CardTitle>
                <CardDescription>
                  Configurações globais do sistema de analytics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="auto-refresh">Atualização Automática</Label>
                    <p className="text-sm text-muted-foreground">
                      Atualizar dados automaticamente a cada 5 minutos
                    </p>
                  </div>
                  <Switch id="auto-refresh" />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="real-time">Dados em Tempo Real</Label>
                    <p className="text-sm text-muted-foreground">
                      Habilitar atualizações em tempo real
                    </p>
                  </div>
                  <Switch id="real-time" />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="notifications">Notificações</Label>
                    <p className="text-sm text-muted-foreground">
                      Receber notificações de alertas críticos
                    </p>
                  </div>
                  <Switch id="notifications" defaultChecked />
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
                  <Select defaultValue="pdf">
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
                  <Select defaultValue="monthly">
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
                  <Switch id="auto-reports" />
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
                  <Select defaultValue="5">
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
                  <Select defaultValue="90">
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

            {/* Ações */}
            <Card>
              <CardHeader>
                <CardTitle>Ações do Sistema</CardTitle>
                <CardDescription>
                  Operações de manutenção e limpeza
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-start">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Limpar Cache
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Download className="h-4 w-4 mr-2" />
                  Exportar Configurações
                </Button>
                <Button variant="outline" className="w-full justify-start">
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
