import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Package, Users, Calendar, TrendingUp, Shield, HardHat, Eye, Hand } from "lucide-react";

const PlanningByEPI = ({ data, loading = false }) => {
  
  // Agrupar dados por EPI
  const epiGroups = useMemo(() => {
    if (!data || !data.byDate) return [];
    
    const groups = {};
    
    data.byDate.forEach(dateGroup => {
      dateGroup.replacements.forEach(replacement => {
        const epiKey = replacement.equipmentDescription;
        
        if (!groups[epiKey]) {
          groups[epiKey] = {
            equipmentDescription: replacement.equipmentDescription,
            equipmentCA: replacement.equipmentCA,
            protectionType: replacement.protectionType,
            totalQuantity: 0,
            uniqueEmployees: new Set(),
            replacements: [],
            dates: new Set()
          };
        }
        
        groups[epiKey].totalQuantity += replacement.quantity;
        groups[epiKey].uniqueEmployees.add(replacement.employeeMatricula);
        groups[epiKey].replacements.push(replacement);
        groups[epiKey].dates.add(dateGroup.date);
      });
    });
    
    // Converter Set para array e ordenar por quantidade
    return Object.values(groups)
      .map(group => ({
        ...group,
        uniqueEmployees: group.uniqueEmployees.size,
        dates: Array.from(group.dates).sort()
      }))
      .sort((a, b) => b.totalQuantity - a.totalQuantity);
  }, [data]);
  
  // Calcular estatísticas
  const stats = useMemo(() => {
    if (!epiGroups.length) return { totalTypes: 0, totalQuantity: 0, totalEmployees: 0 };
    
    const allEmployees = new Set();
    let totalQuantity = 0;
    
    epiGroups.forEach(group => {
      totalQuantity += group.totalQuantity;
      group.replacements.forEach(r => allEmployees.add(r.employeeMatricula));
    });
    
    return {
      totalTypes: epiGroups.length,
      totalQuantity,
      totalEmployees: allEmployees.size
    };
  }, [epiGroups]);
  
  // Função para obter ícone do EPI
  const getEPIIcon = (description) => {
    const desc = description.toLowerCase();
    if (desc.includes('capacete') || desc.includes('helmet')) return HardHat;
    if (desc.includes('óculos') || desc.includes('proteção visual')) return Eye;
    if (desc.includes('luva') || desc.includes('glove')) return Hand;
    return Shield;
  };
  
  // Função para obter cor baseada na quantidade
  const getQuantityColor = (quantity, maxQuantity) => {
    const percentage = (quantity / maxQuantity) * 100;
    if (percentage >= 80) return 'bg-red-500';
    if (percentage >= 60) return 'bg-orange-500';
    if (percentage >= 40) return 'bg-yellow-500';
    return 'bg-green-500';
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
            <span className="text-muted-foreground">Carregando agrupamento por EPI...</span>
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
              <Package className="h-12 w-12 text-muted-foreground/50" />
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
  
  const maxQuantity = Math.max(...epiGroups.map(g => g.totalQuantity));
  
  return (
    <div className="space-y-6">
      {/* Estatísticas Gerais */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <Package className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Tipos de EPI</p>
                <p className="text-2xl font-bold">{stats.totalTypes}</p>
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
      
      {/* Lista de EPIs */}
      <div className="space-y-4">
        {epiGroups.map((group, index) => {
          const IconComponent = getEPIIcon(group.equipmentDescription);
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
                        {group.equipmentDescription}
                      </CardTitle>
                      <CardDescription className="flex items-center space-x-4">
                        <span>CA: {group.equipmentCA}</span>
                        {group.protectionType && (
                          <>
                            <span>•</span>
                            <span>{group.protectionType}</span>
                          </>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary" className="font-mono">
                        {group.totalQuantity} unidades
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
                {/* Período de Reposições */}
                <div className="mb-4">
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Período: {formatDate(group.dates[0])} até {formatDate(group.dates[group.dates.length - 1])}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {group.dates.length} {group.dates.length === 1 ? 'dia' : 'dias'}
                    </Badge>
                  </div>
                </div>
                
                {/* Tabela de Detalhes */}
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Colaborador</TableHead>
                        <TableHead>Matrícula</TableHead>
                        <TableHead>Setor</TableHead>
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
                            {replacement.sector || '-'}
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

PlanningByEPI.propTypes = {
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

export default PlanningByEPI;
