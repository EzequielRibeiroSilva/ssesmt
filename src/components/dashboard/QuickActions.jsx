import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Zap, 
  FileText, 
  Download, 
  RefreshCw,
  Users,
  AlertTriangle,
  HardHat,
  Database,
  Calendar,
  BarChart3
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import dashboardService from '@/services/dashboard.service';

const QuickActions = ({ unitId, onRefresh }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState({});

  // Função para definir estado de loading
  const setActionLoading = (action, isLoading) => {
    setLoading(prev => ({ ...prev, [action]: isLoading }));
  };

  // Função para gerar relatório de conformidade
  const handleGenerateComplianceReport = async () => {
    try {
      setActionLoading('compliance', true);
      const blob = await dashboardService.generateComplianceReport(unitId);
      
      // Criar URL para download
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `relatorio-conformidade-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Relatório de conformidade gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      toast.error('Erro ao gerar relatório de conformidade');
    } finally {
      setActionLoading('compliance', false);
    }
  };

  // Função para exportar lista de vencimentos
  const handleExportExpirations = async () => {
    try {
      setActionLoading('expirations', true);
      const blob = await dashboardService.exportExpirationsList(unitId);
      
      // Criar URL para download
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lista-vencimentos-${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Lista de vencimentos exportada com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar lista:', error);
      toast.error('Erro ao exportar lista de vencimentos');
    } finally {
      setActionLoading('expirations', false);
    }
  };

  // Função para atualizar dados
  const handleRefreshData = () => {
    if (onRefresh) {
      onRefresh();
      toast.success('Dados atualizados!');
    }
  };

  // Ações rápidas disponíveis
  const quickActions = [
    {
      id: 'employees',
      title: 'Gerenciar Funcionários',
      description: 'Visualizar e editar colaboradores',
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      action: () => navigate('/employees'),
      loading: false
    },
    {
      id: 'alerts',
      title: 'Ver Alertas',
      description: 'Pendências e vencimentos',
      icon: AlertTriangle,
      color: 'text-red-600',
      bgColor: 'bg-red-100',
      action: () => navigate('/alerts'),
      loading: false,
      badge: 'Urgente'
    },
    {
      id: 'equipment',
      title: 'Cadastrar EPIs',
      description: 'Gerenciar equipamentos',
      icon: HardHat,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      action: () => navigate('/equipment'),
      loading: false
    },
    {
      id: 'compliance',
      title: 'Relatório de Conformidade',
      description: 'Gerar PDF completo',
      icon: FileText,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      action: handleGenerateComplianceReport,
      loading: loading.compliance
    },
    {
      id: 'expirations',
      title: 'Exportar Vencimentos',
      description: 'Lista em Excel',
      icon: Download,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      action: handleExportExpirations,
      loading: loading.expirations
    },
    {
      id: 'refresh',
      title: 'Atualizar Dados',
      description: 'Recarregar dashboard',
      icon: RefreshCw,
      color: 'text-gray-600',
      bgColor: 'bg-gray-100',
      action: handleRefreshData,
      loading: false
    }
  ];



  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center space-x-2">
          <Zap className="h-5 w-5 text-yellow-600" />
          <span>Ações Rápidas</span>
        </CardTitle>
        <CardDescription>
          Acesso rápido às principais funcionalidades
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Ações Principais */}
        <div className="space-y-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            
            return (
              <Button
                key={action.id}
                variant="outline"
                className="w-full justify-start h-auto p-3"
                onClick={action.action}
                disabled={action.loading}
              >
                <div className="flex items-center space-x-3 w-full">
                  <div className={`p-2 rounded-lg ${action.bgColor}`}>
                    <Icon className={`h-4 w-4 ${action.color} ${action.loading ? 'animate-spin' : ''}`} />
                  </div>
                  <div className="flex-1 text-left">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-sm">{action.title}</span>
                      {action.badge && (
                        <Badge variant="destructive" className="text-xs">
                          {action.badge}
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {action.description}
                    </div>
                  </div>
                </div>
              </Button>
            );
          })}
        </div>

        {/* Informações Úteis */}
        <div className="mt-4 pt-4 border-t border-border">
          <h4 className="text-sm font-medium mb-2">Dicas Rápidas</h4>
          <div className="space-y-2 text-xs text-muted-foreground">
            <div className="flex items-start space-x-2">
              <span className="text-blue-600">•</span>
              <span>Use Ctrl+R para atualizar rapidamente os dados</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-green-600">•</span>
              <span>Relatórios são gerados com dados em tempo real</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-orange-600">•</span>
              <span>Alertas são atualizados automaticamente a cada 5 minutos</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-purple-600">•</span>
              <span>Clique nos gráficos para ver mais detalhes</span>
            </div>
          </div>
        </div>

        {/* Status do Sistema */}
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Status do Sistema</span>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-xs text-green-600">Online</span>
            </div>
          </div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-muted-foreground">Última atualização</span>
            <span className="text-xs text-muted-foreground">
              {new Date().toLocaleTimeString('pt-BR')}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default QuickActions;
