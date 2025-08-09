import React from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, Package, Users, Building2 } from "lucide-react";

const PlanningList = ({ data, loading = false }) => {
  
  if (loading) {
    return (
      <div className="space-y-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-8">
            <div className="flex items-center justify-center space-x-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              <span className="text-muted-foreground">Carregando planejamento...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data || !data.byDate || data.byDate.length === 0) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="p-8">
          <div className="flex flex-col items-center space-y-4 text-center">
            <div className="p-4 rounded-full bg-muted/50 w-fit">
              <Calendar className="h-12 w-12 text-muted-foreground/50" />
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  return (
    <div className="space-y-6">
      {/* Resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Reposições</p>
                <p className="text-2xl font-bold">{data.summary?.totalReplacements || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Colaboradores</p>
                <p className="text-2xl font-bold">{data.summary?.uniqueEmployees || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-green-100">
                <Building2 className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Tipos de EPI</p>
                <p className="text-2xl font-bold">{data.summary?.equipmentTypes || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lista por Data */}
      {data.byDate.map((dateGroup, index) => (
        <Card key={index} className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  {formatDate(dateGroup.date)}
                </CardTitle>
                <CardDescription>
                  {dateGroup.replacements.length} {dateGroup.replacements.length === 1 ? 'reposição programada' : 'reposições programadas'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Colaborador</TableHead>
                    <TableHead>Matrícula</TableHead>
                    <TableHead>Setor</TableHead>
                    <TableHead>Unidade</TableHead>
                    <TableHead>EPI</TableHead>
                    <TableHead>CA</TableHead>
                    <TableHead className="text-center">Qtd</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dateGroup.replacements.map((replacement, idx) => (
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
                      <TableCell>
                        <div>
                          <p className="font-medium">{replacement.equipmentDescription}</p>
                          {replacement.protectionType && (
                            <p className="text-xs text-muted-foreground">
                              {replacement.protectionType}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-mono text-xs">
                          {replacement.equipmentCA}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline">
                          {replacement.quantity}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

PlanningList.propTypes = {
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

export default PlanningList;
