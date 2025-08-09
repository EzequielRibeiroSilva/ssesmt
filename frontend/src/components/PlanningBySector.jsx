import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Building2, Users, Package, TrendingUp, Calendar, BarChart3 } from "lucide-react";

const PlanningBySector = ({ data, loading = false }) => {
  
  // Agrupar dados por setor
  const sectorGroups = useMemo(() => {
    if (!data || !data.byDate) return [];
    
    const groups = {};
    
    data.byDate.forEach(dateGroup => {
      dateGroup.replacements.forEach(replacement => {
        const sectorKey = replacement.sector || 'Não Informado';
        
        if (!groups[sectorKey]) {
          groups[sectorKey] = {
            sectorName: sectorKey,
            totalQuantity: 0,
            uniqueEmployees: new Set(),
            equipmentTypes: new Set(),
            replacements: [],
            dates: new Set(),
            units: new Set()
          };
        }
        
        groups[sectorKey].totalQuantity += replacement.quantity;
        groups[sectorKey].uniqueEmployees.add(replacement.employeeMatricula);
        groups[sectorKey].equipmentTypes.add(replacement.equipmentDescription);
        groups[sectorKey].replacements.push(replacement);
        groups[sectorKey].dates.add(dateGroup.date);
        groups[sectorKey].units.add(replacement.unitName);
      });
    });
    
    // Converter Set para array e ordenar por quantidade
    return Object.values(groups)
      .map(group => ({
        ...group,
        uniqueEmployees: group.uniqueEmployees.size,
        equipmentTypes: group.equipmentTypes.size,
        dates: Array.from(group.dates).sort(),
        units: Array.from(group.units)
      }))
      .sort((a, b) => b.totalQuantity - a.totalQuantity);
  }, [data]);
  
  // Calcular estatísticas
  const stats = useMemo(() => {
    if (!sectorGroups.length) return { totalSectors: 0, totalQuantity: 0, totalEmployees: 0 };
    
    const allEmployees = new Set();
    let totalQuantity = 0;
    
    sectorGroups.forEach(group => {
      totalQuantity += group.totalQuantity;
      group.replacements.forEach(r => allEmployees.add(r.employeeMatricula));
    });
    
    return {
      totalSectors: sectorGroups.length,
      totalQuantity,
      totalEmployees: allEmployees.size
    };
  }, [sectorGroups]);
  
  // Função para obter cor baseada na quantidade
  const getSectorColor = (index) => {
    const colors = [
      'bg-blue-100 text-blue-800',
      'bg-green-100 text-green-800',
      'bg-purple-100 text-purple-800',
      'bg-orange-100 text-orange-800',
      'bg-pink-100 text-pink-800',
      'bg-indigo-100 text-indigo-800'
    ];
    return colors[index % colors.length];
  };
  
  // Função para obter ícone do setor
  const getSectorIcon = (sectorName) => {
    const sector = sectorName.toLowerCase();
    if (sector.includes('produção') || sector.includes('operação')) return BarChart3;
    if (sector.includes('administr') || sector.includes('escritório')) return Building2;
    if (sector.includes('recursos humanos') || sector.includes('rh')) return Users;
    return Building2;
  };
  
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };
  
  if (loading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="p-8">
          <div className="flex items-center justify-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="text-muted-foreground">Carregando agrupamento por setor...</span>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  if (!data || !data.byDate || data.byDate.length === 0) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="p-8">
          <div className="flex flex-col items-center space-y-4 text-center">
            <div className="p-4 rounded-full bg-muted/50 w-fit">
              <Building2 className="h-12 w-12 text-muted-foreground/50" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">
                Nenhuma reposição encontrada
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Não há EPIs programados para reposição no período selecionado.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  const maxQuantity = Math.max(...sectorGroups.map(g => g.totalQuantity));
  
  return (
    <div className="space-y-6">
      {/* Estatísticas Gerais */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <Building2 className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Setores</p>
                <p className="text-2xl font-bold">{stats.totalSectors}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-green-100">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Reposições</p>
                <p className="text-2xl font-bold">{stats.totalQuantity}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-purple-100">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Colaboradores</p>
                <p className="text-2xl font-bold">{stats.totalEmployees}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Lista de Setores */}
      <div className="space-y-4">
        {sectorGroups.map((group, index) => {
          const IconComponent = getSectorIcon(group.sectorName);
          const percentage = (group.totalQuantity / maxQuantity) * 100;
          
          return (
            <Card key={index} className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <IconComponent className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">
                        {group.sectorName}
                      </CardTitle>
                      <CardDescription className="flex items-center space-x-4">
                        <span>{group.equipmentTypes} tipos de EPI</span>
                        <span>•</span>
                        <span>{group.units.length} {group.units.length === 1 ? 'unidade' : 'unidades'}</span>
                      </CardDescription>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary" className="font-mono">
                        {group.totalQuantity} reposições
                      </Badge>
                      <Badge variant="outline">
                        {group.uniqueEmployees} colaboradores
                      </Badge>
                    </div>
                  </div>
                </div>
                
                {/* Barra de Progresso */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                    <span>Volume de reposições</span>
                    <span>{percentage.toFixed(1)}% do total</span>
                  </div>
                  <Progress 
                    value={percentage} 
                    className="h-2"
                  />
                </div>
              </CardHeader>
              
              <CardContent>
                {/* Informações do Setor */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div className="text-sm">
                      <p className="font-medium">Período</p>
                      <p className="text-muted-foreground">
                        {formatDate(group.dates[0])} - {formatDate(group.dates[group.dates.length - 1])}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <div className="text-sm">
                      <p className="font-medium">Tipos de EPI</p>
                      <p className="text-muted-foreground">{group.equipmentTypes} diferentes</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <div className="text-sm">
                      <p className="font-medium">Unidades</p>
                      <p className="text-muted-foreground">
                        {group.units.slice(0, 2).join(', ')}
                        {group.units.length > 2 && ` +${group.units.length - 2}`}
                      </p>
                    </div>
                  </div>
                </div>
                
                {/* Tabela de Detalhes */}
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Colaborador</TableHead>
                        <TableHead>Matrícula</TableHead>
                        <TableHead>EPI</TableHead>
                        <TableHead>Unidade</TableHead>
                        <TableHead className="text-center">Qtd</TableHead>
                        <TableHead>Data</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {group.replacements.slice(0, 5).map((replacement, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">
                            {replacement.employeeName}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-mono text-xs">
                              {replacement.employeeMatricula}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-sm">{replacement.equipmentDescription}</p>
                              <p className="text-xs text-muted-foreground">CA: {replacement.equipmentCA}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            {replacement.unitName}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="secondary">
                              {replacement.quantity}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(replacement.date)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  
                  {group.replacements.length > 5 && (
                    <div className="text-center py-3 text-sm text-muted-foreground border-t">
                      +{group.replacements.length - 5} reposições adicionais
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

PlanningBySector.propTypes = {
  data: PropTypes.shape({
    summary: PropTypes.shape({
      totalReplacements: PropTypes.number,
      uniqueEmployees: PropTypes.number,
      equipmentTypes: PropTypes.number
    }),
    byDate: PropTypes.arrayOf(PropTypes.shape({
      date: PropTypes.string.isRequired,
      replacements: PropTypes.arrayOf(PropTypes.shape({
        employeeName: PropTypes.string.isRequired,
        employeeMatricula: PropTypes.string.isRequired,
        sector: PropTypes.string,
        unitName: PropTypes.string.isRequired,
        equipmentDescription: PropTypes.string.isRequired,
        equipmentCA: PropTypes.string.isRequired,
        protectionType: PropTypes.string,
        quantity: PropTypes.number.isRequired
      })).isRequired
    })).isRequired
  }),
  loading: PropTypes.bool
};

export default PlanningBySector;
