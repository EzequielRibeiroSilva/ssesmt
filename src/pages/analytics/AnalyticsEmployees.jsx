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
import { Progress } from "@/components/ui/progress";
import { 
  Users, 
  Search, 
  Filter,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  Eye,
  Calendar,
  Award
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dashboardService from '@/services/dashboard.service';
import api from '@/services/api';
import { toast } from 'sonner';

const AnalyticsEmployees = () => {
  const { user } = useAuth();
  const { selectedUnit } = useUnit();
  
  // Estados
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [sortBy, setSortBy] = useState('engagement');
  const [currentPage, setCurrentPage] = useState(1);
  const [employeesData, setEmployeesData] = useState([]);
  const [stats, setStats] = useState({});
  
  const itemsPerPage = 10;

  // Carregar dados
  useEffect(() => {
    loadEmployeesAnalytics();
  }, [selectedUnit]);

  const loadEmployeesAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const unitId = selectedUnit?.id || null;
      const data = await dashboardService.getEmployeesAnalytics(unitId);

      if (data?.success) {
        // Mapear dados da API para o formato esperado pelo frontend
        const mappedEmployees = data.data.employees.map(emp => ({
          id: emp.id,
          name: emp.name,
          setor: emp.setor,
          funcao: emp.funcao,
          admissao: emp.admissao,
          status: emp.status,
          engagementScore: emp.complianceScore, // Usar compliance score como engagement
          totalConfirmations: emp.totalConfirmations,
          confirmationRate: emp.confirmationRate,
          avgResponseTime: 3.5, // Valor padrão - implementar cálculo real depois
          lastActivity: emp.lastActivity,
          epiDeliveries: emp.activeEpis,
          trainings: 0, // Implementar quando tiver dados de treinamento
          alerts: emp.expiringEpis,
          trend: emp.riskLevel === 'baixo' ? 'up' : emp.riskLevel === 'alto' ? 'down' : 'stable'
        }));

        setEmployeesData(mappedEmployees);

        // Usar estatísticas da API
        setStats({
          totalEmployees: data.data.summary.totalEmployees,
          avgEngagement: data.data.summary.avgComplianceScore,
          highPerformers: mappedEmployees.filter(emp => emp.engagementScore >= 90).length,
          needsAttention: data.data.summary.highRiskEmployees
        });
      }

    } catch (err) {
      console.error('Erro ao carregar analytics de funcionários:', err);
      setError('Erro ao carregar dados dos funcionários. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  // Filtrar e ordenar dados
  const filteredAndSortedEmployees = React.useMemo(() => {
    let filtered = employeesData.filter(employee => {
      const matchesSearch = employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           employee.setor.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           employee.funcao.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesFilter = filterBy === 'all' || 
        (filterBy === 'high' && employee.engagementScore >= 90) ||
        (filterBy === 'medium' && employee.engagementScore >= 70 && employee.engagementScore < 90) ||
        (filterBy === 'low' && employee.engagementScore < 70) ||
        (filterBy === 'alerts' && employee.alerts > 0);
      
      return matchesSearch && matchesFilter;
    });

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'engagement':
          return b.engagementScore - a.engagementScore;
        case 'confirmations':
          return b.totalConfirmations - a.totalConfirmations;
        case 'responseTime':
          return a.avgResponseTime - b.avgResponseTime;
        case 'name':
          return a.name.localeCompare(b.name);
        case 'admissao':
          return new Date(b.admissao) - new Date(a.admissao);
        default:
          return 0;
      }
    });

    return filtered;
  }, [employeesData, searchTerm, filterBy, sortBy]);

  // Paginação
  const totalPages = Math.ceil(filteredAndSortedEmployees.length / itemsPerPage);
  const paginatedEmployees = filteredAndSortedEmployees.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getEngagementColor = (score) => {
    if (score >= 90) return 'text-green-600 bg-green-50';
    if (score >= 70) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'up': return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'down': return <TrendingDown className="h-4 w-4 text-red-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  // Função para exportar relatório de funcionários em Excel
  const handleExportReport = async () => {
    try {
      console.log('🔄 Iniciando exportação de relatório de funcionários...');
      console.log('📊 Dados de funcionários:', employeesData);
      console.log('📊 Estatísticas:', stats);
      console.log('👤 Usuário logado:', user);

      // Verificar se o usuário está logado
      if (!user) {
        toast.error('Usuário não está logado');
        return;
      }

      toast.info('Gerando relatório Excel de funcionários...');

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Token de acesso não encontrado');
        return;
      }

      // Preparar parâmetros específicos para relatório de funcionários
      const params = {
        type: 'employees', // Identificar que é um relatório de funcionários
        searchTerm: searchTerm,
        filterBy: filterBy,
        sortBy: sortBy
      };

      // Adicionar unitId se selecionado
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log('📊 Parâmetros da exportação:', params);
      console.log('🌐 URL da requisição: /analytics/export/excel');

      // Fazer download do arquivo usando a mesma abordagem das outras páginas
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
      link.download = `relatorio_funcionarios_${new Date().toISOString().slice(0, 10)}.xlsx`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      console.log('✅ Download do relatório de funcionários iniciado com sucesso');
      toast.success('Relatório Excel de funcionários exportado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao exportar relatório de funcionários:', error);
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

      toast.error(`Erro ao exportar relatório Excel: ${errorMessage}`);
    }
  };

  // Função para ver perfil do funcionário
  const handleViewProfile = (employee) => {
    toast.info(`Visualizando perfil de: ${employee.name}`);
    // Aqui você poderia navegar para uma página de perfil detalhado
    // navigate(`/employees/${employee.id}/profile`);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-20 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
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
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Análise de Funcionários
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {stats.totalEmployees} {stats.totalEmployees === 1 ? 'funcionário analisado' : 'funcionários analisados'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Perfis de engajamento e performance individual
            </p>
          </div>

          <Button
            variant="outline"
            className="w-full lg:w-auto flex items-center gap-2 font-medium"
            onClick={handleExportReport}
          >
            <Download className="h-4 w-4" />
            Exportar Relatório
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

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total de Funcionários</p>
                <p className="text-3xl font-bold tracking-tight text-foreground">{stats.totalEmployees}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Engajamento Médio</p>
                <p className="text-3xl font-bold tracking-tight text-foreground">{stats.avgEngagement}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <Award className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Alto Desempenho</p>
                <p className="text-3xl font-bold tracking-tight text-primary">{stats.highPerformers}</p>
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
                <p className="text-sm font-medium text-muted-foreground">Precisam de Atenção</p>
                <p className="text-3xl font-bold tracking-tight text-destructive">{stats.needsAttention}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros e Busca - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Buscar funcionário, setor ou função..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="font-medium"
              />
            </div>

            <Select value={filterBy} onValueChange={setFilterBy}>
              <SelectTrigger className="w-full sm:w-48 font-medium">
                <SelectValue placeholder="Filtrar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="high">Alto Engajamento (≥90%)</SelectItem>
                <SelectItem value="medium">Médio Engajamento (70-89%)</SelectItem>
                <SelectItem value="low">Baixo Engajamento (&lt;70%)</SelectItem>
                <SelectItem value="alerts">Com Alertas</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-48 font-medium">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="engagement">Engajamento</SelectItem>
                <SelectItem value="confirmations">Confirmações</SelectItem>
                <SelectItem value="responseTime">Tempo Resposta</SelectItem>
                <SelectItem value="name">Nome</SelectItem>
                <SelectItem value="admissao">Data Admissão</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Funcionários - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold">Funcionários ({filteredAndSortedEmployees.length})</CardTitle>
          <CardDescription className="text-muted-foreground">
            Página {currentPage} de {totalPages} • {filteredAndSortedEmployees.length} funcionários encontrados
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-4">
            {paginatedEmployees.map((employee) => (
              <div key={employee.id} className="border border-border/50 rounded-xl p-6 hover:shadow-sm transition-all duration-200">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-4">
                      <h3 className="font-semibold text-lg text-foreground">{employee.name}</h3>
                      <Badge
                        className={cn("flex items-center gap-1 font-medium", getEngagementColor(employee.engagementScore))}
                      >
                        {employee.engagementScore}% engajamento
                      </Badge>
                      {getTrendIcon(employee.trend)}
                      {employee.alerts > 0 && (
                        <Badge variant="destructive" className="font-medium">
                          {employee.alerts} alertas
                        </Badge>
                      )}
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 text-sm bg-muted/20 p-3 rounded-lg">
                      <div>
                        <span className="text-muted-foreground font-medium">Setor:</span>
                        <span className="ml-1 font-semibold text-foreground">{employee.setor}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium">Função:</span>
                        <span className="ml-1 font-semibold text-foreground">{employee.funcao}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium">Confirmações:</span>
                        <span className="ml-1 font-semibold text-foreground">{employee.totalConfirmations}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium">Taxa:</span>
                        <span className="ml-1 font-semibold text-foreground">{employee.confirmationRate}%</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium">Tempo Médio:</span>
                        <span className="ml-1 font-semibold text-foreground">{employee.avgResponseTime}h</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium">Última Atividade:</span>
                        <span className="ml-1 font-semibold text-foreground">
                          {new Date(employee.lastActivity).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2 font-medium"
                    onClick={() => handleViewProfile(employee)}
                  >
                    <Eye className="h-4 w-4" />
                    Ver Perfil
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Paginação */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Anterior
              </Button>
              
              <span className="text-sm text-muted-foreground">
                Página {currentPage} de {totalPages}
              </span>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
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

export default AnalyticsEmployees;
