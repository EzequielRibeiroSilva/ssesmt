import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useUnit } from '@/context/UnitContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Filter,
  Download,
  TrendingUp,
  TrendingDown,
  Minus,
  Users,
  Shield,
  AlertTriangle,
  CheckCircle,
  Building2,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dashboardService from '@/services/dashboard.service';
import api from '@/services/api';
import { toast } from 'sonner';

const AnalyticsSectors = () => {
  const { user } = useAuth();
  const { selectedUnit } = useUnit();
  
  // Estados
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [sortBy, setSortBy] = useState('employees');
  const [currentPage, setCurrentPage] = useState(1);
  const [sectorsData, setSectorsData] = useState([]);
  const [stats, setStats] = useState({});
  
  const itemsPerPage = 10;

  // Carregar dados
  useEffect(() => {
    loadSectorsData();
  }, [selectedUnit]);

  const loadSectorsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const unitId = selectedUnit?.id || null;
      const data = await dashboardService.getSectorsAnalysis(unitId);

      if (data?.success) {
        setSectorsData(data.data || []);
        calculateStats(data.data || []);
      }
    } catch (err) {
      console.error('Erro ao carregar análise por setor:', err);
      setError('Erro ao carregar dados dos setores. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (sectors) => {
    const totalSectors = sectors.length;
    const totalEmployees = sectors.reduce((sum, sector) => sum + sector.totalEmployees, 0);
    const avgCompliance = sectors.length > 0
      ? Math.round(sectors.reduce((sum, sector) => sum + sector.complianceRate, 0) / sectors.length)
      : 0;
    const criticalSectors = sectors.filter(sector => sector.complianceRate < 70).length;

    setStats({
      totalSectors,
      totalEmployees,
      avgCompliance,
      criticalSectors
    });
  };

  // Estado para controlar exportação
  const [exporting, setExporting] = React.useState(false);
  const [selectedPeriod, setSelectedPeriod] = React.useState(30);

  // Função para exportar relatório em Excel
  const handleExportReport = async () => {
    try {
      console.log('🔄 Iniciando exportação de relatório de setores...');
      console.log('📊 Dados de setores:', sectorsData);
      console.log('👤 Usuário logado:', user);

      // Verificar se o usuário está logado
      if (!user) {
        toast.error('Usuário não está logado');
        return;
      }

      setExporting(true);
      toast.info('Gerando relatório Excel de setores...');

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Token de acesso não encontrado');
        setExporting(false);
        return;
      }

      // Preparar parâmetros específicos para relatório de setores
      const params = {
        type: 'sectors', // Identificar que é um relatório de setores
        period: selectedPeriod
      };

      // Adicionar unitId se selecionado
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log('📊 Parâmetros da exportação:', params);
      console.log('🌐 URL da requisição: /analytics/export/excel');

      // Fazer download do arquivo usando a mesma abordagem da página de visão geral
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

      // Criar URL para download (seguindo exatamente o padrão da implementação funcional)
      const blob = new Blob([response.data], {
        type: response.headers['content-type'] || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Definir nome do arquivo
      const timestamp = new Date().toISOString().slice(0, 10);
      const filename = `relatorio_setores_${timestamp}.xlsx`;
      link.setAttribute('download', filename);

      console.log('💾 Iniciando download do arquivo:', filename);

      // Fazer download
      document.body.appendChild(link);
      link.click();
      link.remove();

      // Limpar URL após um pequeno delay
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 100);

      toast.success('Relatório Excel de setores exportado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao exportar relatório de setores:', error);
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
    } finally {
      setExporting(false);
    }
  };

  // Função para ver detalhes do setor
  const handleViewDetails = (sector) => {
    // Simular navegação para detalhes do setor
    toast.info(`Visualizando detalhes do setor: ${sector.name}`);
    // Aqui você poderia navegar para uma página de detalhes ou abrir um modal
    // navigate(`/analytics/sectors/${sector.id}`);
  };

  // Filtrar e ordenar dados
  const filteredAndSortedSectors = React.useMemo(() => {
    let filtered = sectorsData.filter(sector => {
      const matchesSearch = sector.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter = filterBy === 'all' || 
        (filterBy === 'critical' && sector.complianceRate < 70) ||
        (filterBy === 'good' && sector.complianceRate >= 90) ||
        (filterBy === 'medium' && sector.complianceRate >= 70 && sector.complianceRate < 90);
      
      return matchesSearch && matchesFilter;
    });

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'employees':
          return b.totalEmployees - a.totalEmployees;
        case 'compliance':
          return b.complianceRate - a.complianceRate;
        case 'alerts':
          return b.criticalAlerts - a.criticalAlerts;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

    return filtered;
  }, [sectorsData, searchTerm, filterBy, sortBy]);

  // Paginação
  const totalPages = Math.ceil(filteredAndSortedSectors.length / itemsPerPage);
  const paginatedSectors = filteredAndSortedSectors.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getComplianceColor = (rate) => {
    if (rate >= 90) return 'text-green-600 bg-green-50';
    if (rate >= 70) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getComplianceIcon = (rate) => {
    if (rate >= 90) return <CheckCircle className="h-4 w-4" />;
    if (rate >= 70) return <Minus className="h-4 w-4" />;
    return <AlertTriangle className="h-4 w-4" />;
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
                <Building2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Análise por Setor
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {stats.totalSectors} {stats.totalSectors === 1 ? 'setor analisado' : 'setores analisados'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Análise detalhada de conformidade e performance por setor
            </p>
          </div>

          <div className="flex flex-col space-y-3 lg:flex-row lg:space-y-0 lg:space-x-3">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(parseInt(e.target.value))}
              className="px-3 py-2 border border-input bg-background rounded-md text-sm font-medium"
            >
              <option value={7}>Últimos 7 dias</option>
              <option value={30}>Últimos 30 dias</option>
              <option value={90}>Últimos 90 dias</option>
              <option value={365}>Último ano</option>
            </select>

            <Button
              variant="outline"
              className="flex items-center gap-2 font-medium"
              onClick={handleExportReport}
              disabled={exporting}
            >
              {exporting ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Exportar Relatório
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

      {/* Cards de Estatísticas - Design Minimalista */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <Building2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total de Setores</p>
                <p className="text-3xl font-bold tracking-tight text-foreground">{stats.totalSectors}</p>
              </div>
            </div>
          </CardContent>
        </Card>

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
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Conformidade Média</p>
                <p className="text-3xl font-bold tracking-tight text-foreground">{stats.avgCompliance}%</p>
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
                <p className="text-sm font-medium text-muted-foreground">Setores Críticos</p>
                <p className="text-3xl font-bold tracking-tight text-destructive">{stats.criticalSectors}</p>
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
                placeholder="Buscar setor..."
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
                <SelectItem value="all">Todos os Setores</SelectItem>
                <SelectItem value="critical">Críticos (&lt;70%)</SelectItem>
                <SelectItem value="medium">Médios (70-89%)</SelectItem>
                <SelectItem value="good">Bons (≥90%)</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-48 font-medium">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="employees">Nº Funcionários</SelectItem>
                <SelectItem value="compliance">Conformidade</SelectItem>
                <SelectItem value="alerts">Alertas</SelectItem>
                <SelectItem value="name">Nome</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Setores - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold">Setores ({filteredAndSortedSectors.length})</CardTitle>
          <CardDescription className="text-muted-foreground">
            Página {currentPage} de {totalPages} • {filteredAndSortedSectors.length} setores encontrados
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-4">
            {paginatedSectors.map((sector) => (
              <div key={sector.name} className="border border-border/50 rounded-xl p-6 hover:shadow-sm transition-all duration-200">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="font-semibold text-lg text-foreground">{sector.name}</h3>
                      <Badge
                        className={cn("flex items-center gap-1 font-medium", getComplianceColor(sector.complianceRate))}
                      >
                        {getComplianceIcon(sector.complianceRate)}
                        {sector.complianceRate}%
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-muted/20 p-3 rounded-lg">
                      <div>
                        <span className="text-muted-foreground font-medium">Funcionários:</span>
                        <span className="ml-1 font-semibold text-foreground">{sector.totalEmployees}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium">EPIs:</span>
                        <span className="ml-1 font-semibold text-foreground">{sector.totalEpis}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium">Conformes:</span>
                        <span className="ml-1 font-semibold text-primary">{sector.compliantEmployees}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium">Alertas:</span>
                        <span className="ml-1 font-semibold text-destructive">{sector.criticalAlerts}</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewDetails(sector)}
                    className="font-medium"
                  >
                    Ver Detalhes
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

export default AnalyticsSectors;
