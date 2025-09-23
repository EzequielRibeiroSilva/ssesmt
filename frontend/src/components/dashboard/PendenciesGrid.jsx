import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  HardHat, 
  GraduationCap,
  Stethoscope,
  FileText,
  CheckCircle,
  AlertTriangle,
  Clock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PendenciesGrid = ({ data }) => {
  const navigate = useNavigate();
  
  // Dados padrão caso não haja dados
  const defaultData = {
    epis: {
      total: 0,
      pending: 0,
      expiring: 0,
      compliant: 0
    },
    exams: {
      total: 0,
      pending: 0,
      expiring: 0,
      compliant: 0
    },
    trainings: {
      total: 0,
      pending: 0,
      expiring: 0,
      compliant: 0
    },
    programs: {
      total: 0,
      pending: 0,
      expiring: 0,
      compliant: 0
    }
  };

  const stats = data?.data || defaultData;

  // Verificar se há dados para exibir
  const hasData = () => {
    return Object.values(stats).some(category => (category.total || 0) > 0);
  };

  const dataExists = hasData();

  // Configuração das categorias
  const categories = [
    {
      key: 'epis',
      title: 'EPIs',
      icon: HardHat,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      route: '/equipment',
      description: 'Equipamentos de Proteção'
    },
    {
      key: 'exams',
      title: 'Exames',
      icon: Stethoscope,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      route: '/employees-aso',
      description: 'ASO'
    },
    {
      key: 'trainings',
      title: 'Treinamentos',
      icon: GraduationCap,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
      route: '/trainings',
      description: 'Capacitações e Cursos'
    },
    {
      key: 'programs',
      title: 'Programas',
      icon: FileText,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200',
      route: '/programas-sst',
      description: 'PGR, PCMSO e outros'
    }
  ];

  // Função para calcular taxa de conformidade
  const getComplianceRate = (categoryData) => {
    const total = categoryData.total || 0;
    const compliant = categoryData.compliant || 0;
    return total > 0 ? Math.round((compliant / total) * 100) : 0;
  };

  // Função para obter status baseado na conformidade
  const getComplianceStatus = (rate) => {
    if (rate >= 90) return { 
      variant: 'default', 
      label: 'Excelente',
      color: 'text-primary'
    };
    if (rate >= 70) return { 
      variant: 'secondary', 
      label: 'Bom',
      color: 'text-muted-foreground'
    };
    return { 
      variant: 'destructive', 
      label: 'Crítico',
      color: 'text-destructive'
    };
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-semibold">Pendências por Categoria</CardTitle>
        <CardDescription className="text-muted-foreground">
          Visão consolidada das pendências por área
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {!dataExists ? (
          /* Mensagem quando não há dados */
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Nenhuma pendência encontrada</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Cadastre colaboradores e configure EPIs para visualizar pendências
            </p>
            <div className="grid grid-cols-2 gap-2 max-w-xs mx-auto">
              <Badge variant="outline" className="text-xs">EPIs: 0/0</Badge>
              <Badge variant="outline" className="text-xs">Exames: 0/0</Badge>
              <Badge variant="outline" className="text-xs">Treinamentos: 0/0</Badge>
              <Badge variant="outline" className="text-xs">Programas: 0/0</Badge>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {categories.map((category) => {
                const categoryData = stats[category.key] || defaultData[category.key];
                const complianceRate = getComplianceRate(categoryData);
                const status = getComplianceStatus(complianceRate);
                const Icon = category.icon;

                const hasPendencies = (categoryData.pending || 0) > 0 || (categoryData.expiring || 0) > 0;

                return (
                  <div
                    key={category.key}
                    className={`p-4 border rounded-xl hover:shadow-sm transition-all cursor-pointer ${category.borderColor} ${category.bgColor}`}
                    onClick={() => navigate(category.route)}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-lg bg-white/80">
                          <Icon className={`h-5 w-5 ${category.color}`} />
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{category.title}</div>
                          <div className="text-xs text-muted-foreground">{category.description}</div>
                        </div>
                      </div>
                      <Badge variant={status.variant} className="text-xs">
                        {status.label}
                      </Badge>
                    </div>

                    {/* Taxa de Conformidade */}
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-foreground">Conformidade</span>
                        <span className={`text-sm font-bold ${status.color}`}>
                          {complianceRate}%
                        </span>
                      </div>
                      <Progress value={complianceRate} className="h-2" />
                    </div>

                    {/* Estatísticas */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 bg-white/60 rounded-lg">
                        <div className="text-lg font-bold text-destructive">
                          {categoryData.pending || 0}
                        </div>
                        <div className="text-xs text-muted-foreground">Vencidos</div>
                      </div>

                      <div className="p-2 bg-white/60 rounded-lg">
                        <div className="text-lg font-bold text-orange-600">
                          {categoryData.expiring || 0}
                        </div>
                        <div className="text-xs text-muted-foreground">Próximos</div>
                      </div>

                      <div className="p-2 bg-white/60 rounded-lg">
                        <div className="text-lg font-bold text-primary">
                          {categoryData.compliant || 0}
                        </div>
                        <div className="text-xs text-muted-foreground">Em dia</div>
                      </div>
                    </div>

                    {/* Total */}
                    <div className="mt-3 pt-3 border-t border-white/60">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Total de itens:</span>
                        <span className="font-semibold text-foreground">
                          {categoryData.total || 0}
                        </span>
                      </div>
                    </div>

                    {/* Indicador de Urgência */}
                    {hasPendencies && (
                      <div className="mt-2 flex items-center space-x-1">
                        <AlertTriangle className="h-3 w-3 text-destructive" />
                        <span className="text-xs text-destructive font-medium">
                          Requer atenção
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Resumo Geral */}
            <div className="mt-6 pt-4 border-t border-border">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-lg font-bold text-destructive">
                    {Object.values(stats).reduce((sum, cat) => sum + (cat.pending || 0), 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">Total Vencidos</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-orange-600">
                    {Object.values(stats).reduce((sum, cat) => sum + (cat.expiring || 0), 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">Total Próximos</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-primary">
                    {Object.values(stats).reduce((sum, cat) => sum + (cat.compliant || 0), 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">Total Em Dia</div>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default PendenciesGrid;
