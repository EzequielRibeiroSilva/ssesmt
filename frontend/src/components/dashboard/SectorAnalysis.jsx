import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Building2, Users, AlertTriangle, CheckCircle } from 'lucide-react';
import { limitDescription } from '@/utils/textUtils';

const SectorAnalysis = ({ data }) => {
  // Dados padrão caso não haja dados
  const defaultData = {
    sectors: [],
    totalEmployees: 0,
    totalSectors: 0
  };

  const stats = data?.data || defaultData;

  // Função para obter cor baseada na conformidade - Sistema Minimalista
  const getComplianceColor = (rate) => {
    if (rate >= 90) return 'text-primary';
    if (rate >= 70) return 'text-muted-foreground';
    return 'text-destructive';
  };

  const getComplianceBadge = (rate) => {
    if (rate >= 90) return { variant: 'default', label: 'Excelente' };
    if (rate >= 70) return { variant: 'secondary', label: 'Boa' };
    return { variant: 'destructive', label: 'Crítica' };
  };

  // Ordenar setores por conformidade (menor primeiro para destacar problemas)
  const sortedSectors = [...(stats.sectors || [])].sort((a, b) => a.complianceRate - b.complianceRate);

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-semibold">Análise por Setor</CardTitle>
            <CardDescription className="text-muted-foreground">
              Conformidade de EPIs por setor da empresa
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold text-foreground">{stats.totalSectors || 0}</div>
            <div className="text-sm font-medium text-muted-foreground">setores</div>
            <div className="text-xs text-muted-foreground">{stats.totalEmployees || 0} colaboradores</div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {!sortedSectors.length ? (
          <div className="text-center py-12">
            <Building2 className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">Nenhum dado de setor disponível</p>
            <p className="text-xs text-muted-foreground mt-1">Os dados aparecerão quando houver colaboradores cadastrados</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedSectors.map((sector, index) => {
              const badge = getComplianceBadge(sector.complianceRate);

              return (
                <div key={index} className="border border-border/50 rounded-xl p-5 hover:shadow-sm transition-shadow">
                  {/* Header do setor */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <span className="font-semibold text-foreground">{sector.name}</span>
                        <Badge variant={badge.variant} className="ml-2 text-xs font-medium">
                          {badge.label}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-2xl font-bold tracking-tight ${getComplianceColor(sector.complianceRate)}`}>
                        {sector.complianceRate}%
                      </div>
                    </div>
                  </div>

                  {/* Barra de progresso */}
                  <div className="mb-3">
                    <Progress 
                      value={sector.complianceRate} 
                      className="h-2"
                    />
                  </div>

                  {/* Estatísticas do setor */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <Users className="h-4 w-4 text-blue-600" />
                      <div>
                        <div className="font-medium">{sector.totalEmployees || 0}</div>
                        <div className="text-xs text-muted-foreground">Colaboradores</div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <div>
                        <div className="font-medium">{sector.compliantEmployees || 0}</div>
                        <div className="text-xs text-muted-foreground">Em dia</div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      <div>
                        <div className="font-medium">{sector.nonCompliantEmployees || 0}</div>
                        <div className="text-xs text-muted-foreground">Pendentes</div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 bg-purple-600 rounded-full" />
                      <div>
                        <div className="font-medium">{sector.totalEpis || 0}</div>
                        <div className="text-xs text-muted-foreground">EPIs ativos</div>
                      </div>
                    </div>
                  </div>

                  {/* Alertas específicos do setor */}
                  {sector.criticalAlerts > 0 && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <div className="flex items-center space-x-2 text-red-600">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-sm font-medium">
                          {sector.criticalAlerts} alerta{sector.criticalAlerts > 1 ? 's' : ''} crítico{sector.criticalAlerts > 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Principais EPIs do setor */}
                  {sector.topEpis && sector.topEpis.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <div className="text-xs text-muted-foreground mb-2">Principais EPIs:</div>
                      <div className="flex flex-wrap gap-1">
                        {sector.topEpis.slice(0, 3).map((epi, epiIndex) => (
                          <Badge key={epiIndex} variant="outline" className="text-xs">
                            {limitDescription(epi.description)}
                          </Badge>
                        ))}
                        {sector.topEpis.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{sector.topEpis.length - 3} mais
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Resumo geral */}
        {sortedSectors.length > 0 && (
          <div className="mt-6 pt-4 border-t border-border">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-lg font-bold text-green-600">
                  {sortedSectors.filter(s => s.complianceRate >= 90).length}
                </div>
                <div className="text-xs text-muted-foreground">Setores Excelentes</div>
              </div>
              <div>
                <div className="text-lg font-bold text-yellow-600">
                  {sortedSectors.filter(s => s.complianceRate >= 70 && s.complianceRate < 90).length}
                </div>
                <div className="text-xs text-muted-foreground">Setores Bons</div>
              </div>
              <div>
                <div className="text-lg font-bold text-red-600">
                  {sortedSectors.filter(s => s.complianceRate < 70).length}
                </div>
                <div className="text-xs text-muted-foreground">Setores Críticos</div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SectorAnalysis;
