import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Settings, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';
import { trace } from '@/lib/trace';

const ExamConfigurationPanel = ({
  title,
  selectedExams = [],
  onExamsChange,
  entityType = 'sector', // 'sector' ou 'function'
  entityId,
  examTypes = [], // Receber examTypes como prop
  loadingExamTypes = false, // Receber loading como prop
  onExamTypesUpdate // Callback para atualizar examTypes no componente pai
}) => {
  const [loading, setLoading] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newExamType, setNewExamType] = useState({
    nome: '',
    descricao: '',
    categoria: 'clinico',
    obrigatorio: false,
    periodicidadePadrao: 'anual',
    tiposASOAplicaveis: ['admissional', 'periodico', 'demissional']
  });

  // Opções de periodicidade
  const periodicidadeOptions = [
    { value: 'mensal', label: 'Mensal' },
    { value: 'bimestral', label: 'Bimestral' },
    { value: 'trimestral', label: 'Trimestral' },
    { value: 'semestral', label: 'Semestral' },
    { value: 'anual', label: 'Anual' },
    { value: 'bienal', label: 'Bienal' }
  ];

  // Opções de tipos de ASO
  const tiposASOOptions = [
    { value: 'admissional', label: 'Admissional' },
    { value: 'periodico', label: 'Periódico' },
    { value: 'retorno_trabalho', label: 'Retorno ao Trabalho' },
    { value: 'mudanca_funcao', label: 'Mudança de Função' },
    { value: 'demissional', label: 'Demissional' }
  ];

  // Função para recarregar tipos de exames após criar um novo
  const fetchExamTypes = async () => {
    try {
      setLoading(true);
      const response = await api.get('/exam-types');
      const examTypesData = response.data.data || [];

      // Remover duplicatas baseado no nome
      const uniqueExamTypes = examTypesData.filter((exam, index, self) =>
        index === self.findIndex(e => e.nome === exam.nome)
      );

      // Notificar o componente pai para atualizar os examTypes
      if (onExamTypesUpdate) {
        onExamTypesUpdate(uniqueExamTypes);
      }
    } catch (error) {
      console.error('Erro ao buscar tipos de exames:', error);
      toast.error('Erro ao carregar tipos de exames');
    } finally {
      setLoading(false);
    }
  };

  const handleExamToggle = (examTypeId, checked) => {
    if (checked) {
      // Adicionar exame com configurações padrão
      const newExam = {
        examTypeId: examTypeId,
        periodicidade: 'anual',
        obrigatorio: false,
        tiposASO: ['admissional', 'periodico', 'demissional'],
        observacoes: ''
      };

      const updatedExams = [...selectedExams, newExam];
      onExamsChange(updatedExams);
    } else {
      // Remover exame
      const updatedExams = selectedExams.filter(exam => exam.examTypeId !== examTypeId);
      onExamsChange(updatedExams);
    }
  };

  const handleExamConfigChange = (examTypeId, field, value) => {
    const updatedExams = selectedExams.map(exam => {
      if (exam.examTypeId === examTypeId) {
        return { ...exam, [field]: value };
      }
      return exam;
    });
    onExamsChange(updatedExams);
  };

  const handleTiposASOChange = (examTypeId, tipoASO, checked) => {
    const exam = selectedExams.find(e => e.examTypeId === examTypeId);
    if (!exam) return;

    let newTiposASO = [...(exam.tiposASO || [])];
    
    if (checked) {
      if (!newTiposASO.includes(tipoASO)) {
        newTiposASO.push(tipoASO);
      }
    } else {
      newTiposASO = newTiposASO.filter(tipo => tipo !== tipoASO);
    }

    handleExamConfigChange(examTypeId, 'tiposASO', newTiposASO);
  };

  const isExamSelected = (examTypeId) => {
    return selectedExams.some(exam => exam.examTypeId === examTypeId);
  };

  const getExamConfig = (examTypeId) => {
    return selectedExams.find(exam => exam.examTypeId === examTypeId) || {};
  };

  const handleCreateExamType = async () => {
    trace.group('[EXAM-TYPE] createType', newExamType);

    try {
      if (!newExamType.nome.trim()) {
        trace.warn('Nome do exame é obrigatório');
        toast.error('Nome do exame é obrigatório');
        return;
      }

      trace.info('📤 Enviando payload para criação de exame:', newExamType);
      console.log('🔍 [EXAM TYPE] Payload sendo enviado:', newExamType);
      const response = await api.post('/exam-types', newExamType);
      
      if (response.data.success) {
        trace.info('✅ Tipo de exame criado com sucesso:', response.data.data.nome);
        toast.success('Tipo de exame criado com sucesso');
        setNewExamType({
          nome: '',
          descricao: '',
          categoria: 'clinico',
          obrigatorio: false,
          periodicidadePadrao: 'anual',
          tiposASOAplicaveis: ['admissional', 'periodico', 'demissional']
        });
        setShowCreateDialog(false);
        fetchExamTypes();
      }
    } catch (error) {
      trace.error('❌ Erro ao criar tipo de exame:', error.response?.data || error.message);
      console.error('Erro ao criar tipo de exame:', error);

      // Tratamento específico para erro 409 (duplicidade)
      if (error.response?.status === 409) {
        const existingExam = error.response.data.existingExam;
        trace.warn('⚠️ Exame já existe, selecionando automaticamente:', existingExam?.nome);
        toast.info('Tipo de exame já existe. Selecionado automaticamente.');

        // Fechar dialog e selecionar o exame existente se possível
        setShowCreateDialog(false);
        if (existingExam && onExamSelect) {
          onExamSelect(existingExam);
        }
      } else {
        toast.error('Erro ao criar tipo de exame');
      }
    } finally {
      trace.end();
    }
  };

  if (loadingExamTypes || loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-sm text-muted-foreground">Carregando tipos de exames...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">{title}</CardTitle>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Novo Tipo
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Novo Tipo de Exame</DialogTitle>
              <DialogDescription>
                Crie um novo tipo de exame personalizado para sua empresa.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="nome">Nome do Exame *</Label>
                <Input
                  id="nome"
                  value={newExamType.nome}
                  onChange={(e) => setNewExamType(prev => ({ ...prev, nome: e.target.value }))}
                  placeholder="Ex: Exame Toxicológico Específico"
                />
              </div>
              <div>
                <Label htmlFor="descricao">Descrição</Label>
                <Textarea
                  id="descricao"
                  value={newExamType.descricao}
                  onChange={(e) => setNewExamType(prev => ({ ...prev, descricao: e.target.value }))}
                  placeholder="Descrição detalhada do exame..."
                  rows={3}
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button onClick={handleCreateExamType} className="flex-1">
                  Criar Exame
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowCreateDialog(false)}
                  className="flex-1"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="space-y-4">
        {examTypes.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Nenhum tipo de exame disponível
          </div>
        ) : (
          <div className="space-y-4">
            {examTypes.map((examType) => {
              const isSelected = isExamSelected(examType.id);
              const config = getExamConfig(examType.id);
              
              return (
                <div key={examType.id} className="border rounded-lg p-4 space-y-4">
                  {/* Header do Exame */}
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) => handleExamToggle(examType.id, checked)}
                    />
                    <div>
                      <div className="font-medium">{examType.nome}</div>
                      {examType.descricao && (
                        <div className="text-sm text-muted-foreground">{examType.descricao}</div>
                      )}
                    </div>
                  </div>

                  {/* Configurações do Exame (só aparece se selecionado) */}
                  {isSelected && (
                    <div className="ml-6 space-y-4 pl-4">
                      {/* Periodicidade e Obrigatório */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm">Periodicidade</Label>
                          <Select
                            value={config.periodicidade || 'anual'}
                            onValueChange={(value) => handleExamConfigChange(examType.id, 'periodicidade', value)}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {periodicidadeOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-center space-x-2 pt-6">
                          <Checkbox
                            checked={config.obrigatorio || false}
                            onCheckedChange={(checked) => handleExamConfigChange(examType.id, 'obrigatorio', checked)}
                          />
                          <Label className="text-sm">Exame obrigatório</Label>
                        </div>
                      </div>

                      {/* Tipos de ASO */}
                      <div>
                        <Label className="text-sm mb-2 block">Tipos de ASO Aplicáveis</Label>
                        <div className="grid grid-cols-2 gap-2">
                          {tiposASOOptions.map(option => (
                            <div key={option.value} className="flex items-center space-x-2">
                              <Checkbox
                                checked={(config.tiposASO || []).includes(option.value)}
                                onCheckedChange={(checked) => handleTiposASOChange(examType.id, option.value, checked)}
                              />
                              <Label className="text-sm">{option.label}</Label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Observações */}
                      <div>
                        <Label className="text-sm">Observações</Label>
                        <Textarea
                          value={config.observacoes || ''}
                          onChange={(e) => handleExamConfigChange(examType.id, 'observacoes', e.target.value)}
                          placeholder="Observações específicas para este exame..."
                          rows={2}
                          className="text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Resumo dos Exames Selecionados */}
        {selectedExams.length > 0 && (
          <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
            <div className="text-sm font-medium text-green-800 mb-2">
              Resumo: {selectedExams.length} exame(s) configurado(s)
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedExams.map((exam) => {
                const examType = examTypes.find(et => et.id === exam.examTypeId);
                return (
                  <Badge key={exam.examTypeId} variant="secondary" className="text-xs">
                    {examType?.nome} - {exam.periodicidade}
                    {exam.obrigatorio && ' (Obrigatório)'}
                  </Badge>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ExamConfigurationPanel;
