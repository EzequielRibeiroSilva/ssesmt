import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Stethoscope, Users, Calendar, TrendingUp, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUnit } from "../context/UnitContext";
import api from '@/services/api';
import { useToast } from '@/hooks/use-toast';

const ASOResults = ({ data, loading = false, filters = {} }) => {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const { selectedUnit } = useUnit();
  const { toast } = useToast();

  // Função para gerar PDF profissional via backend
  const handlePrintList = async () => {
    try {
      setIsGeneratingPDF(true);
      console.log('📄 Gerando PDF do cronograma de ASO...');

      // Construir parâmetros da query
      const queryParams = new URLSearchParams();
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);
      if (selectedUnit?.id) queryParams.append('unitId', selectedUnit.id);

      // Fazer requisição para o endpoint backend
      const response = await api.get(`/alerts/aso/generate-pdf?${queryParams.toString()}`, {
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
      link.download = `cronograma_aso_${startDate}_${endDate}_${Date.now()}.pdf`;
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
        description: "PDF do cronograma de ASO gerado com sucesso!",
      });

    } catch (error) {
      console.error('❌ Erro ao gerar PDF:', error);
      
      let errorMessage = 'Erro ao gerar PDF. Tente novamente.';
      
      if (error.response?.status === 404) {
        errorMessage = 'Nenhum exame ASO encontrado para o período selecionado.';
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
        totalExams: 0,
        uniqueEmployees: 0,
        examTypes: 0
      };
    }

    const allExams = data.byDate.flatMap(dateGroup => dateGroup.exams || []);
    const uniqueEmployees = new Set(allExams.map(e => e.employeeMatricula)).size;
    const examTypes = new Set(allExams.map(e => e.examType || 'Não especificado')).size;

    return {
      totalExams: allExams.length,
      uniqueEmployees,
      examTypes
    };
  }, [data]);

  // Processar dados para resumo de exames
  const examSummary = useMemo(() => {
    if (!data || !data.byDate) return { items: [], total: 0 };

    const examGroups = {};
    
    data.byDate.forEach(dateGroup => {
      (dateGroup.exams || []).forEach(exam => {
        const key = exam.examType || 'Não especificado';
        if (!examGroups[key]) {
          examGroups[key] = {
            type: exam.examType || 'Não especificado',
            quantity: 0
          };
        }
        examGroups[key].quantity += 1;
      });
    });

    const items = Object.values(examGroups).sort((a, b) => b.quantity - a.quantity);
    const total = items.reduce((sum, item) => sum + item.quantity, 0);

    return { items, total };
  }, [data]);

  // Processar dados para lista de colaboradores
  const collaboratorsList = useMemo(() => {
    if (!data || !data.byDate) return [];

    return data.byDate.flatMap(dateGroup => 
      (dateGroup.exams || []).map(exam => ({
        ...exam,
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
              <p className="text-sm text-muted-foreground">Carregando cronograma de ASO...</p>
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
              <Stethoscope className="h-12 w-12 text-muted-foreground/50" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">
                Nenhum exame encontrado
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Não há exames ASO programados para o período selecionado.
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
                <Stethoscope className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Exames</p>
                <p className="text-2xl font-bold">{stats.totalExams}</p>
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
                <p className="text-2xl font-bold">{stats.examTypes}</p>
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

      {/* Resumo de Exames Necessários */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Stethoscope className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Resumo de Exames Necessários</CardTitle>
                <CardDescription>
                  Lista de exames médicos para agendamento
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
            {examSummary.items.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 rounded-lg border bg-muted/30"
              >
                <div className="flex-1">
                  <p className="font-medium text-sm">{item.type}</p>
                  <p className="text-xs text-muted-foreground">Exames necessários</p>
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
                Detalhamento por colaborador para controle de exames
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
                  <TableHead>Exame Médico</TableHead>
                  <TableHead>Tipo ASO</TableHead>
                  <TableHead>Data Vencimento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {collaboratorsList.map((exam, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">
                      {exam.employeeName || exam.employee_name || 'Nome não informado'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        {exam.employeeMatricula || exam.employee_matricula || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {exam.sector || exam.employee_setor || exam.employeeSetor || '-'}
                    </TableCell>
                    <TableCell>
                      {exam.unitName || exam.employee_unidade || exam.employeeUnidade || 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {exam.examesMedicos || exam.exames_medicos || 'Clínico Ocupacional'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {exam.examType || exam.exam_type || exam.tipoExame || 'Não especificado'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {exam.dataVencimento ? new Date(exam.dataVencimento).toLocaleDateString('pt-BR') :
                           exam.expirationDate ? new Date(exam.expirationDate).toLocaleDateString('pt-BR') : '-'}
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

ASOResults.propTypes = {
  data: PropTypes.shape({
    summary: PropTypes.shape({
      totalExams: PropTypes.number,
      uniqueEmployees: PropTypes.number,
      examTypes: PropTypes.number
    }),
    byDate: PropTypes.arrayOf(PropTypes.shape({
      date: PropTypes.string.isRequired,
      exams: PropTypes.arrayOf(PropTypes.shape({
        // Campos flexíveis para suportar diferentes formatos de dados
        employeeName: PropTypes.string,
        employee_name: PropTypes.string,
        employeeMatricula: PropTypes.string,
        employee_matricula: PropTypes.string,
        sector: PropTypes.string,
        employee_setor: PropTypes.string,
        employeeSetor: PropTypes.string,
        unitName: PropTypes.string,
        employee_unidade: PropTypes.string,
        employeeUnidade: PropTypes.string,
        examType: PropTypes.string,
        exam_type: PropTypes.string,
        tipoExame: PropTypes.string,
        examesMedicos: PropTypes.string,
        exames_medicos: PropTypes.string,
        dataVencimento: PropTypes.string,
        expirationDate: PropTypes.string
      })).isRequired
    })).isRequired
  }),
  loading: PropTypes.bool,
  filters: PropTypes.object
};

export default ASOResults;
