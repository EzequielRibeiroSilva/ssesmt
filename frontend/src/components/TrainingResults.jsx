import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { GraduationCap, Users, Calendar, TrendingUp, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUnit } from "../context/UnitContext";
import api from '@/services/api';
import { useToast } from '@/hooks/use-toast';

const TrainingResults = ({ data, loading = false, filters = {} }) => {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const { selectedUnit } = useUnit();
  const { toast } = useToast();

  // Função para gerar PDF profissional via backend
  const handlePrintList = async () => {
    try {
      setIsGeneratingPDF(true);
      console.log('📄 Gerando PDF do cronograma de treinamentos...');

      // Construir parâmetros da query
      const queryParams = new URLSearchParams();
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);
      if (selectedUnit?.id) queryParams.append('unitId', selectedUnit.id);

      // Fazer requisição para o endpoint backend
      const response = await api.get(`/alerts/training/generate-pdf?${queryParams.toString()}`, {
        responseType: 'blob',
        timeout: 30000,
      });

      console.log('✅ Resposta recebida do backend');

      // Verificar se a resposta é válida
      if (!response.data || response.data.size === 0) {
        throw new Error('PDF vazio recebido do servidor');
      }

      // Criar blob do PDF
      const blob = new Blob([response.data], { 
        type: 'application/pdf' 
      });

      console.log('📄 Blob criado, tamanho:', blob.size, 'bytes');

      // Criar URL para download
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Nome do arquivo baseado nas datas
      const startDate = filters.startDate || 'inicio';
      const endDate = filters.endDate || 'fim';
      link.download = `cronograma_treinamentos_${startDate}_${endDate}_${Date.now()}.pdf`;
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
        description: "PDF do cronograma de treinamentos gerado com sucesso!",
      });

    } catch (error) {
      console.error('❌ Erro ao gerar PDF:', error);
      
      let errorMessage = 'Erro ao gerar PDF. Tente novamente.';
      
      if (error.response?.status === 404) {
        errorMessage = 'Nenhum treinamento encontrado para o período selecionado.';
      } else if (error.response?.status === 400) {
        errorMessage = 'Parâmetros inválidos. Verifique as datas selecionadas.';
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

  // Processar dados para estatísticas
  const stats = useMemo(() => {
    if (!data || !data.byDate) {
      return {
        totalTrainings: 0,
        uniqueEmployees: 0,
        trainingTypes: 0
      };
    }

    const allTrainings = data.byDate.flatMap(dateGroup => dateGroup.trainings || []);
    const uniqueEmployees = new Set(allTrainings.map(t => t.employeeMatricula)).size;
    const trainingTypes = new Set(allTrainings.map(t => t.trainingType)).size;

    return {
      totalTrainings: allTrainings.length,
      uniqueEmployees,
      trainingTypes
    };
  }, [data]);

  // Processar dados para resumo de treinamentos
  const trainingSummary = useMemo(() => {
    if (!data || !data.byDate) return { items: [], total: 0 };

    const trainingGroups = {};
    
    data.byDate.forEach(dateGroup => {
      (dateGroup.trainings || []).forEach(training => {
        const key = training.trainingType;
        if (!trainingGroups[key]) {
          trainingGroups[key] = {
            type: training.trainingType,
            quantity: 0
          };
        }
        trainingGroups[key].quantity += 1;
      });
    });

    const items = Object.values(trainingGroups).sort((a, b) => b.quantity - a.quantity);
    const total = items.reduce((sum, item) => sum + item.quantity, 0);

    return { items, total };
  }, [data]);

  // Processar dados para lista de colaboradores
  const collaboratorsList = useMemo(() => {
    if (!data || !data.byDate) return [];

    return data.byDate.flatMap(dateGroup => 
      (dateGroup.trainings || []).map(training => ({
        ...training,
        date: dateGroup.date
      }))
    ).sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [data]);

  if (loading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-sm text-muted-foreground">Carregando cronograma de treinamentos...</p>
            </div>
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
              <GraduationCap className="h-12 w-12 text-muted-foreground/50" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">
                Nenhum treinamento encontrado
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Não há treinamentos programados para renovação no período selecionado.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <GraduationCap className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Treinamentos</p>
                <p className="text-2xl font-bold">{stats.totalTrainings}</p>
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
                <p className="text-sm font-medium text-muted-foreground">Tipos Diferentes</p>
                <p className="text-2xl font-bold">{stats.trainingTypes}</p>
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
                <p className="text-2xl font-bold">{stats.uniqueEmployees}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Resumo de Treinamentos Necessários */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <GraduationCap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Resumo de Treinamentos Necessários</CardTitle>
                <CardDescription>
                  Lista de treinamentos para renovação e compra
                </CardDescription>
              </div>
            </div>
            <Button
              onClick={handlePrintList}
              disabled={isGeneratingPDF}
              className="bg-[#1D493C] hover:bg-[#1D493C]/90 text-white"
              size="sm"
            >
              <Printer className="h-4 w-4 mr-2" />
              {isGeneratingPDF ? "Gerando..." : "Baixar PDF"}
            </Button>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trainingSummary.items.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 rounded-lg border bg-muted/30"
              >
                <div className="flex-1">
                  <p className="font-medium text-sm">{item.type}</p>
                  <p className="text-xs text-muted-foreground">Renovações necessárias</p>
                </div>
                <Badge variant="secondary" className="ml-3 font-mono text-lg px-3 py-1">
                  {item.quantity}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Lista de Colaboradores */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">Lista de Colaboradores</CardTitle>
              <CardDescription>
                Detalhamento por colaborador para controle de renovação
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
                  <TableHead>Treinamento</TableHead>
                  <TableHead>Data Vencimento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {collaboratorsList.map((training, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">
                      {training.employeeName}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        {training.employeeMatricula}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {training.sector || '-'}
                    </TableCell>
                    <TableCell>
                      {training.unitName}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {training.trainingType}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {new Date(training.expirationDate).toLocaleDateString('pt-BR')}
                        </span>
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

TrainingResults.propTypes = {
  data: PropTypes.shape({
    summary: PropTypes.shape({
      totalTrainings: PropTypes.number,
      uniqueEmployees: PropTypes.number,
      trainingTypes: PropTypes.number
    }),
    byDate: PropTypes.arrayOf(PropTypes.shape({
      date: PropTypes.string.isRequired,
      trainings: PropTypes.arrayOf(PropTypes.shape({
        employeeName: PropTypes.string.isRequired,
        employeeMatricula: PropTypes.string.isRequired,
        sector: PropTypes.string,
        unitName: PropTypes.string.isRequired,
        trainingType: PropTypes.string.isRequired,
        expirationDate: PropTypes.string.isRequired
      })).isRequired
    })).isRequired
  }),
  loading: PropTypes.bool,
  filters: PropTypes.object
};

export default TrainingResults;
