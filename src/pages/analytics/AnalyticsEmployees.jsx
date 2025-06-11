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
      toast.info('Gerando relatório Excel de funcionários...');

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
      link.download = `relatorio_funcionarios_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('Relatório Excel de funcionários exportado com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
      toast.error('Erro ao exportar relatório Excel');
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
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Análise de Funcionários</h1>
          <p className="text-muted-foreground mt-1">
            Perfis de engajamento e performance individual
          </p>
        </div>
        <Button
          variant="outline"
          className="flex items-center gap-2"
          onClick={handleExportReport}
        >
          <Download className="h-4 w-4" />
          Exportar Relatório
        </Button>
      </div>

      {/* Erro */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total de Funcionários</p>
                <p className="text-2xl font-bold">{stats.totalEmployees}</p>
              </div>
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Engajamento Médio</p>
                <p className="text-2xl font-bold">{stats.avgEngagement}%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Alto Desempenho</p>
                <p className="text-2xl font-bold text-green-600">{stats.highPerformers}</p>
              </div>
              <Award className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Precisam de Atenção</p>
                <p className="text-2xl font-bold text-red-600">{stats.needsAttention}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros e Busca */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Buscar funcionário, setor ou função..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <Select value={filterBy} onValueChange={setFilterBy}>
              <SelectTrigger className="w-full sm:w-48">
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
              <SelectTrigger className="w-full sm:w-48">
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

      {/* Lista de Funcionários */}
      <Card>
        <CardHeader>
          <CardTitle>Funcionários ({filteredAndSortedEmployees.length})</CardTitle>
          <CardDescription>
            Página {currentPage} de {totalPages} • {filteredAndSortedEmployees.length} funcionários encontrados
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {paginatedEmployees.map((employee) => (
              <div key={employee.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="font-semibold text-lg">{employee.name}</h3>
                      <Badge 
                        className={cn("flex items-center gap-1", getEngagementColor(employee.engagementScore))}
                      >
                        {employee.engagementScore}% engajamento
                      </Badge>
                      {getTrendIcon(employee.trend)}
                      {employee.alerts > 0 && (
                        <Badge variant="destructive">
                          {employee.alerts} alertas
                        </Badge>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Setor:</span>
                        <span className="ml-1 font-medium">{employee.setor}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Função:</span>
                        <span className="ml-1 font-medium">{employee.funcao}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Confirmações:</span>
                        <span className="ml-1 font-medium">{employee.totalConfirmations}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Taxa:</span>
                        <span className="ml-1 font-medium">{employee.confirmationRate}%</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Tempo Médio:</span>
                        <span className="ml-1 font-medium">{employee.avgResponseTime}h</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Última Atividade:</span>
                        <span className="ml-1 font-medium">
                          {new Date(employee.lastActivity).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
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
