import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Plus, X, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';

const ExamMultiSelect = ({ 
  selectedExams = [], 
  onExamsChange, 
  itemType, // 'setor' ou 'funcao'
  itemName 
}) => {
  const [availableExams, setAvailableExams] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCreateExamModal, setShowCreateExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [loading, setLoading] = useState(false);

  // Estado para adicionar exame
  const [examForm, setExamForm] = useState({
    examTypeId: '',
    periodicidade: 'anual',
    obrigatorio: false,
    tiposASO: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
    observacoes: ''
  });

  // Estado para criar novo tipo de exame
  const [newExamType, setNewExamType] = useState({
    nome: '',
    descricao: '',
    categoria: 'clinico',
    obrigatorio: false,
    periodicidadePadrao: 'anual',
    tiposASOAplicaveis: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional']
  });

  const tiposASO = [
    { id: 'admissional', label: 'Admissional' },
    { id: 'periodico', label: 'Periódico' },
    { id: 'retorno_trabalho', label: 'Retorno ao Trabalho' },
    { id: 'mudanca_funcao', label: 'Mudança de Função' },
    { id: 'demissional', label: 'Demissional' }
  ];

  const categorias = [
    { value: 'clinico', label: 'Clínico' },
    { value: 'laboratorial', label: 'Laboratorial' },
    { value: 'complementar', label: 'Complementar' },
    { value: 'psicologico', label: 'Psicológico' }
  ];

  const periodicidades = [
    { value: 'anual', label: 'Anual' },
    { value: 'semestral', label: 'Semestral' },
    { value: 'bienal', label: 'Bienal' },
    { value: 'conforme_risco', label: 'Conforme Risco' }
  ];

  // Carregar tipos de exames disponíveis
  useEffect(() => {
    loadExamTypes();
  }, []);

  const loadExamTypes = async () => {
    try {
      const response = await api.get('/exam-types');
      setAvailableExams(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar tipos de exames:', error);
      toast.error('Erro ao carregar tipos de exames');
    }
  };

  const resetExamForm = () => {
    setExamForm({
      examTypeId: '',
      periodicidade: 'anual',
      obrigatorio: false,
      tiposASO: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
      observacoes: ''
    });
  };

  const resetNewExamType = () => {
    setNewExamType({
      nome: '',
      descricao: '',
      categoria: 'clinico',
      obrigatorio: false,
      periodicidadePadrao: 'anual',
      tiposASOAplicaveis: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional']
    });
  };

  const handleAddExam = () => {
    if (!examForm.examTypeId) {
      toast.error('Selecione um tipo de exame');
      return;
    }

    const examType = availableExams.find(e => e.id === parseInt(examForm.examTypeId));
    if (!examType) return;

    // Verificar se já existe
    const exists = selectedExams.some(e => e.examTypeId === parseInt(examForm.examTypeId));
    if (exists) {
      toast.error('Este exame já foi adicionado');
      return;
    }

    const newExam = {
      ...examForm,
      examTypeId: parseInt(examForm.examTypeId),
      examType: examType,
      id: Date.now() // ID temporário para o frontend
    };

    onExamsChange([...selectedExams, newExam]);
    resetExamForm();
    setShowAddModal(false);
    toast.success('Exame adicionado com sucesso');
  };

  const handleEditExam = (exam) => {
    setExamForm({
      examTypeId: exam.examTypeId.toString(),
      periodicidade: exam.periodicidade,
      obrigatorio: exam.obrigatorio,
      tiposASO: exam.tiposASO,
      observacoes: exam.observacoes || ''
    });
    setEditingExam(exam);
    setShowAddModal(true);
  };

  const handleUpdateExam = () => {
    if (!examForm.examTypeId) {
      toast.error('Selecione um tipo de exame');
      return;
    }

    const examType = availableExams.find(e => e.id === parseInt(examForm.examTypeId));
    if (!examType) return;

    const updatedExams = selectedExams.map(exam => 
      exam.id === editingExam.id 
        ? {
            ...examForm,
            examTypeId: parseInt(examForm.examTypeId),
            examType: examType,
            id: exam.id
          }
        : exam
    );

    onExamsChange(updatedExams);
    resetExamForm();
    setEditingExam(null);
    setShowAddModal(false);
    toast.success('Exame atualizado com sucesso');
  };

  const handleRemoveExam = (examId) => {
    const updatedExams = selectedExams.filter(exam => exam.id !== examId);
    onExamsChange(updatedExams);
    toast.success('Exame removido com sucesso');
  };

  const handleCreateExamType = async () => {
    if (!newExamType.nome.trim()) {
      toast.error('Nome do exame é obrigatório');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/exam-types', newExamType);
      
      // Atualizar lista de exames disponíveis
      setAvailableExams(prev => [...prev, response.data.data]);
      
      // Selecionar automaticamente o novo exame criado
      setExamForm(prev => ({
        ...prev,
        examTypeId: response.data.data.id.toString()
      }));

      resetNewExamType();
      setShowCreateExamModal(false);
      toast.success('Novo tipo de exame criado com sucesso');
    } catch (error) {
      console.error('Erro ao criar tipo de exame:', error);
      toast.error(error.response?.data?.message || 'Erro ao criar tipo de exame');
    } finally {
      setLoading(false);
    }
  };

  const handleTipoASOChange = (tipoId, checked) => {
    if (checked) {
      setExamForm(prev => ({
        ...prev,
        tiposASO: [...prev.tiposASO, tipoId]
      }));
    } else {
      setExamForm(prev => ({
        ...prev,
        tiposASO: prev.tiposASO.filter(id => id !== tipoId)
      }));
    }
  };

  const handleNewExamTipoASOChange = (tipoId, checked) => {
    if (checked) {
      setNewExamType(prev => ({
        ...prev,
        tiposASOAplicaveis: [...prev.tiposASOAplicaveis, tipoId]
      }));
    } else {
      setNewExamType(prev => ({
        ...prev,
        tiposASOAplicaveis: prev.tiposASOAplicaveis.filter(id => id !== tipoId)
      }));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Exames para {itemType === 'setor' ? 'Setor' : 'Função'}: {itemName}</span>
          <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={() => {
                resetExamForm();
                setEditingExam(null);
              }}>
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Exame
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingExam ? 'Editar Exame' : 'Adicionar Exame'}
                </DialogTitle>
                <DialogDescription>
                  {editingExam ? 'Edite as configurações do exame selecionado.' : 'Selecione um tipo de exame e configure suas propriedades.'}
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="examType">Tipo de Exame *</Label>
                  <div className="flex gap-2">
                    <Select 
                      value={examForm.examTypeId} 
                      onValueChange={(value) => setExamForm(prev => ({ ...prev, examTypeId: value }))}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Selecione o tipo de exame" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableExams.map((exam) => (
                          <SelectItem key={exam.id} value={exam.id.toString()}>
                            <div className="flex items-center gap-2">
                              <span>{exam.nome}</span>
                              {exam.customizado && (
                                <Badge variant="secondary" className="text-xs">
                                  Customizado
                                </Badge>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Dialog open={showCreateExamModal} onOpenChange={setShowCreateExamModal}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Plus className="w-4 h-4" />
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
                              placeholder="Ex: Exame Cardiológico"
                            />
                          </div>

                          <div>
                            <Label htmlFor="descricao">Descrição</Label>
                            <Textarea
                              id="descricao"
                              value={newExamType.descricao}
                              onChange={(e) => setNewExamType(prev => ({ ...prev, descricao: e.target.value }))}
                              placeholder="Descrição detalhada do exame..."
                            />
                          </div>

                          <div>
                            <Label htmlFor="categoria">Categoria</Label>
                            <Select 
                              value={newExamType.categoria} 
                              onValueChange={(value) => setNewExamType(prev => ({ ...prev, categoria: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {categorias.map((cat) => (
                                  <SelectItem key={cat.value} value={cat.value}>
                                    {cat.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label htmlFor="periodicidadePadrao">Periodicidade Padrão</Label>
                            <Select 
                              value={newExamType.periodicidadePadrao} 
                              onValueChange={(value) => setNewExamType(prev => ({ ...prev, periodicidadePadrao: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {periodicidades.map((per) => (
                                  <SelectItem key={per.value} value={per.value}>
                                    {per.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label>Tipos de ASO Aplicáveis</Label>
                            <div className="grid grid-cols-2 gap-2 mt-2">
                              {tiposASO.map((tipo) => (
                                <div key={tipo.id} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`new-aso-${tipo.id}`}
                                    checked={newExamType.tiposASOAplicaveis.includes(tipo.id)}
                                    onCheckedChange={(checked) => handleNewExamTipoASOChange(tipo.id, checked)}
                                  />
                                  <Label htmlFor={`new-aso-${tipo.id}`} className="text-sm">
                                    {tipo.label}
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id="obrigatorioNew"
                              checked={newExamType.obrigatorio}
                              onCheckedChange={(checked) => setNewExamType(prev => ({ ...prev, obrigatorio: checked }))}
                            />
                            <Label htmlFor="obrigatorioNew">Exame obrigatório por lei</Label>
                          </div>

                          <div className="flex gap-2 pt-4">
                            <Button 
                              onClick={handleCreateExamType} 
                              disabled={loading}
                              className="flex-1"
                            >
                              {loading ? 'Criando...' : 'Criar Exame'}
                            </Button>
                            <Button 
                              variant="outline" 
                              onClick={() => {
                                resetNewExamType();
                                setShowCreateExamModal(false);
                              }}
                              className="flex-1"
                            >
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>

                <div>
                  <Label htmlFor="periodicidade">Periodicidade</Label>
                  <Select 
                    value={examForm.periodicidade} 
                    onValueChange={(value) => setExamForm(prev => ({ ...prev, periodicidade: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {periodicidades.map((per) => (
                        <SelectItem key={per.value} value={per.value}>
                          {per.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Tipos de ASO</Label>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {tiposASO.map((tipo) => (
                      <div key={tipo.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`aso-${tipo.id}`}
                          checked={examForm.tiposASO.includes(tipo.id)}
                          onCheckedChange={(checked) => handleTipoASOChange(tipo.id, checked)}
                        />
                        <Label htmlFor={`aso-${tipo.id}`} className="text-sm">
                          {tipo.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="obrigatorio"
                    checked={examForm.obrigatorio}
                    onCheckedChange={(checked) => setExamForm(prev => ({ ...prev, obrigatorio: checked }))}
                  />
                  <Label htmlFor="obrigatorio">Exame obrigatório</Label>
                </div>

                <div>
                  <Label htmlFor="observacoes">Observações</Label>
                  <Textarea
                    id="observacoes"
                    value={examForm.observacoes}
                    onChange={(e) => setExamForm(prev => ({ ...prev, observacoes: e.target.value }))}
                    placeholder="Observações específicas para este exame..."
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button 
                    onClick={editingExam ? handleUpdateExam : handleAddExam}
                    className="flex-1"
                  >
                    {editingExam ? 'Atualizar' : 'Adicionar'}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      resetExamForm();
                      setEditingExam(null);
                      setShowAddModal(false);
                    }}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        {selectedExams.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">
            Nenhum exame adicionado. Clique em "Adicionar Exame" para começar.
          </p>
        ) : (
          <div className="space-y-3">
            {selectedExams.map((exam) => (
              <div key={exam.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium">{exam.examType?.nome}</span>
                    {exam.obrigatorio && (
                      <Badge variant="destructive" className="text-xs">
                        Obrigatório
                      </Badge>
                    )}
                    {exam.examType?.customizado && (
                      <Badge variant="secondary" className="text-xs">
                        Customizado
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <span>Periodicidade: {periodicidades.find(p => p.value === exam.periodicidade)?.label}</span>
                    {exam.observacoes && (
                      <span className="ml-4">• {exam.observacoes}</span>
                    )}
                  </div>
                  <div className="flex gap-1 mt-1">
                    {exam.tiposASO.map(tipo => (
                      <Badge key={tipo} variant="outline" className="text-xs">
                        {tiposASO.find(t => t.id === tipo)?.label}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEditExam(exam)}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveExam(exam.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ExamMultiSelect;
