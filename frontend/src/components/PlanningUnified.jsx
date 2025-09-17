import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Package, Users, Calendar, TrendingUp, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUnit } from "../context/UnitContext";
import api from '@/services/api';
import { useToast } from '@/hooks/use-toast';

const PlanningUnified = ({ data, loading = false, filters = {} }) => {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const { selectedUnit } = useUnit();
  const { toast } = useToast();

  // Função para gerar PDF profissional via backend
  const handlePrintList = async () => {
    try {
      setIsGeneratingPDF(true);
      console.log('📄 Gerando PDF do planejamento de EPIs...');

      // Construir parâmetros da query
      const queryParams = new URLSearchParams();
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);
      if (selectedUnit?.id) queryParams.append('unitId', selectedUnit.id);

      // Fazer requisição para o endpoint backend
      const response = await api.get(`/planning/replacements/generate-pdf?${queryParams.toString()}`, {
        responseType: 'blob',
        timeout: 30000,
      });

      // Verificar se a resposta é válida
      console.log('📊 Resposta recebida:', {
        size: response.data.size || response.data.length,
        type: response.headers['content-type'],
        status: response.status
      });

      // Criar blob para download
      const blob = new Blob([response.data], { type: 'application/pdf' });

      // Verificar se o blob não está vazio
      if (blob.size === 0) {
        throw new Error('PDF recebido está vazio');
      }

      // Criar URL para download
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Nome do arquivo baseado nas datas
      const startDate = filters.startDate || 'inicio';
      const endDate = filters.endDate || 'fim';
      link.download = `planejamento_epis_${startDate}_${endDate}_${Date.now()}.pdf`;
      link.style.display = 'none';

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();

      // Aguardar um pouco antes de limpar
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);

      toast({
        title: "Sucesso",
        description: "PDF do planejamento gerado com sucesso!",
      });

    } catch (error) {
      console.error('❌ Erro ao gerar PDF do planejamento:', error);

      let errorMessage = 'Erro ao gerar PDF do planejamento';

      if (error.response?.status === 404) {
        errorMessage = 'Nenhuma reposição encontrada para o período selecionado';
      } else if (error.response?.status === 400) {
        errorMessage = 'Parâmetros inválidos para geração do PDF';
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = 'Timeout na geração do PDF. Tente novamente.';
      }

      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsGeneratingPDF(false);
    }
  };


  // Processar dados para resumo de EPIs
  const epiSummary = useMemo(() => {
    if (!data || !data.byDate) return [];
    
    const epiCount = {};
    let totalItems = 0;
    
    data.byDate.forEach(dateGroup => {
      dateGroup.replacements.forEach(replacement => {
        const epiKey = replacement.equipmentDescription;
        
        if (!epiCount[epiKey]) {
          epiCount[epiKey] = {
            description: replacement.equipmentDescription,
            ca: replacement.equipmentCA,
            quantity: 0
          };
        }
        
        epiCount[epiKey].quantity += replacement.quantity;
        totalItems += replacement.quantity;
      });
    });
    
    return {
      items: Object.values(epiCount).sort((a, b) => b.quantity - a.quantity),
      totalItems
    };
  }, [data]);
  
  // Processar lista de colaboradores ordenada por data
  const collaboratorsList = useMemo(() => {
    if (!data || !data.byDate) return [];
    
    const allReplacements = [];
    
    data.byDate.forEach(dateGroup => {
      dateGroup.replacements.forEach(replacement => {
        allReplacements.push({
          ...replacement,
          date: dateGroup.date
        });
      });
    });
    
    return allReplacements.sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [data]);
  
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };
  
  if (loading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="p-8">
          <div className="flex items-center justify-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="text-muted-foreground">Carregando planejamento...</span>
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
  
  return (
    <div className="space-y-6">
      {/* Header com Estatísticas Gerais */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-muted/50">
                <Package className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total EPIs</p>
                <p className="text-2xl font-bold">{epiSummary.totalItems}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-muted/50">
                <TrendingUp className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Tipos Diferentes</p>
                <p className="text-2xl font-bold">{epiSummary.items.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-muted/50">
                <Users className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Colaboradores</p>
                <p className="text-2xl font-bold">{collaboratorsList.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Resumo de EPIs Necessários */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">
                Resumo de EPIs Necessários
              </CardTitle>
              <CardDescription>
                Lista de equipamentos para organização e compra
              </CardDescription>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="flex items-center space-x-2"
              onClick={handlePrintList}
              disabled={isGeneratingPDF}
            >
              <Printer className="h-4 w-4" />
              <span>{isGeneratingPDF ? 'Gerando PDF...' : 'Baixar PDF'}</span>
            </Button>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {epiSummary.items.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 rounded-lg border bg-muted/30"
              >
                <div className="flex-1">
                  <p className="font-medium text-sm">{item.description}</p>
                  <p className="text-xs text-muted-foreground">CA: {item.ca}</p>
                </div>
                <Badge variant="secondary" className="ml-3 font-mono text-lg px-3 py-1">
                  {item.quantity}
                </Badge>
              </div>
            ))}
          </div>
          
          {/* Total */}
          <div className="mt-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                <span className="font-semibold text-primary">TOTAL GERAL</span>
              </div>
              <Badge variant="default" className="bg-primary text-white font-mono text-xl px-4 py-2">
                {epiSummary.totalItems} EPIs
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Lista Detalhada de Colaboradores */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div>
            <CardTitle className="text-lg">
              Lista de Colaboradores
            </CardTitle>
            <CardDescription>
              Detalhamento por colaborador para controle de entrega
            </CardDescription>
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
                  <TableHead>Data Vencimento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {collaboratorsList.map((replacement, index) => (
                  <TableRow key={index}>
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
                        <p className="font-medium text-sm">{replacement.equipmentDescription}</p>
                        {replacement.protectionType && (
                          <p className="text-xs text-muted-foreground">{replacement.protectionType}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        {replacement.equipmentCA}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary">
                        {replacement.quantity}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{formatDate(replacement.date)}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

PlanningUnified.propTypes = {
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
  loading: PropTypes.bool,
  filters: PropTypes.shape({
    startDate: PropTypes.string,
    endDate: PropTypes.string,
    unitId: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  })
};

export default PlanningUnified;
