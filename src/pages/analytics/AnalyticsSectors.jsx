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
  Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dashboardService from '@/services/dashboard.service';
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

  // Função para exportar relatório em Excel
  const handleExportReport = async () => {
    try {
      toast.info('Gerando relatório Excel...');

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
      link.download = `relatorio_setores_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('Relatório Excel exportado com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
      toast.error('Erro ao exportar relatório Excel');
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
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Análise por Setor</h1>
          <p className="text-muted-foreground mt-1">
            Análise detalhada de conformidade e performance por setor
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
                <p className="text-sm font-medium text-muted-foreground">Total de Setores</p>
                <p className="text-2xl font-bold">{stats.totalSectors}</p>
              </div>
              <Building2 className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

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
                <p className="text-sm font-medium text-muted-foreground">Conformidade Média</p>
                <p className="text-2xl font-bold">{stats.avgCompliance}%</p>
              </div>
              <Shield className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Setores Críticos</p>
                <p className="text-2xl font-bold text-red-600">{stats.criticalSectors}</p>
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
                  placeholder="Buscar setor..."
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
                <SelectItem value="all">Todos os Setores</SelectItem>
                <SelectItem value="critical">Críticos (&lt;70%)</SelectItem>
                <SelectItem value="medium">Médios (70-89%)</SelectItem>
                <SelectItem value="good">Bons (≥90%)</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-48">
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

      {/* Lista de Setores */}
      <Card>
        <CardHeader>
          <CardTitle>Setores ({filteredAndSortedSectors.length})</CardTitle>
          <CardDescription>
            Página {currentPage} de {totalPages} • {filteredAndSortedSectors.length} setores encontrados
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {paginatedSectors.map((sector) => (
              <div key={sector.name} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-lg">{sector.name}</h3>
                      <Badge 
                        className={cn("flex items-center gap-1", getComplianceColor(sector.complianceRate))}
                      >
                        {getComplianceIcon(sector.complianceRate)}
                        {sector.complianceRate}%
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Funcionários:</span>
                        <span className="ml-1 font-medium">{sector.totalEmployees}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">EPIs:</span>
                        <span className="ml-1 font-medium">{sector.totalEpis}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Conformes:</span>
                        <span className="ml-1 font-medium text-green-600">{sector.compliantEmployees}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Alertas:</span>
                        <span className="ml-1 font-medium text-red-600">{sector.criticalAlerts}</span>
                      </div>
                    </div>
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewDetails(sector)}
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
