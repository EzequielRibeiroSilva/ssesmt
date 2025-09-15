import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { User, Stethoscope, FileText, Upload, AlertCircle, CheckCircle } from "lucide-react";
import asoService from "../../services/aso.service";

const CreateASOModal = ({ isOpen, onClose, employee, onSuccess, editingASO = null }) => {

  // Detectar modo edição
  const isEditing = !!editingASO;

  // Estados do formulário
  const [formData, setFormData] = useState({
    employeeId: '',
    tipoASO: '',
    dataRealizacao: '',
    dataValidade: '',
    medicoResponsavel: '',
    crmMedico: '',
    clinicaLocal: '',
    resultadoGeral: '',
    restricoesMedicas: '',
    observacoesMedicas: '',
    proximoExame: ''
  });
  
  const [documentFile, setDocumentFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [availableExams, setAvailableExams] = useState([]);
  const [selectedExams, setSelectedExams] = useState([]);
  const [loadingExams, setLoadingExams] = useState(false);

  // Buscar exames do PCMSO
  const loadExamsFromPCMSO = async () => {
    if (!employee?.id) return;

    setLoadingExams(true);
    try {
      const response = await asoService.getExamsFromPCMSO(employee.id);
      if (response.success && response.data.exams) {
        setAvailableExams(response.data.exams);
      } else {
        setAvailableExams([]);
        toast.info(response.data?.message || "Nenhum exame encontrado no PCMSO para este colaborador");
      }
    } catch (error) {
      console.error('Erro ao buscar exames do PCMSO:', error);
      setAvailableExams([]);
      toast.error("Erro ao buscar exames do PCMSO");
    } finally {
      setLoadingExams(false);
    }
  };

  // Inicializar dados quando o modal abrir
  useEffect(() => {
    if (isOpen && employee) {
      setFormData(prev => ({
        ...prev,
        employeeId: employee.id
      }));
      // Gerar identificador simples
      setIdentifier(`ASO-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`);
      // Buscar exames do PCMSO
      loadExamsFromPCMSO();
    }
  }, [isOpen, employee]);

  // Carregar dados do ASO em edição
  useEffect(() => {
    if (isOpen && editingASO) {
      console.log('🔄 [ASO EDIT] Preenchendo formulário com dados do ASO:', editingASO);

      // Preencher dados básicos
      setFormData({
        employeeId: editingASO.employeeId || '',
        tipoASO: editingASO.tipoASO || '',
        dataRealizacao: editingASO.dataRealizacao ? new Date(editingASO.dataRealizacao).toISOString().split('T')[0] : '',
        dataValidade: editingASO.dataValidade ? new Date(editingASO.dataValidade).toISOString().split('T')[0] : '',
        medicoResponsavel: editingASO.medicoResponsavel || '',
        crmMedico: editingASO.crmMedico || '',
        clinicaLocal: editingASO.clinicaLocal || '',
        resultadoGeral: editingASO.resultadoGeral || '',
        restricoesMedicas: editingASO.restricoesMedicas || '',
        observacoesMedicas: editingASO.observacoesMedicas || '',
        proximoExame: editingASO.proximoExame ? new Date(editingASO.proximoExame).toISOString().split('T')[0] : ''
      });

      // Preencher exames selecionados
      if (editingASO.exams && Array.isArray(editingASO.exams)) {
        const examIds = editingASO.exams.map(exam => exam.examTypeId);
        setSelectedExams(examIds);
        console.log('🔄 [ASO EDIT] Exames carregados:', examIds);
      }

      // Definir identificador
      setIdentifier(editingASO.identificador || '');

      console.log('✅ [ASO EDIT] Formulário preenchido com sucesso');
    } else if (isOpen && !editingASO) {
      // Modo criação - gerar novo identificador
      generateNewIdentifier();
    }
  }, [isOpen, editingASO]);

  // Gerenciar seleção de exames
  const handleExamToggle = (examId) => {
    setSelectedExams(prev => {
      if (prev.includes(examId)) {
        return prev.filter(id => id !== examId);
      } else {
        return [...prev, examId];
      }
    });
  };

  // Atualizar campos do formulário
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Validar formulário
  const validateForm = () => {
    const required = ['tipoASO', 'dataRealizacao', 'medicoResponsavel', 'crmMedico', 'resultadoGeral'];

    for (const field of required) {
      if (!formData[field]) {
        toast.error(`Erro de Validação: O campo ${getFieldLabel(field)} é obrigatório`);
        return false;
      }
    }

    // Validar se pelo menos um exame foi selecionado
    if (selectedExams.length === 0) {
      toast.error("Erro de Validação: Selecione pelo menos um exame realizado");
      return false;
    }

    // Validar arquivo PDF (obrigatório apenas na criação)
    if (!isEditing && !documentFile) {
      toast.error("Erro de Validação: O arquivo PDF do ASO é obrigatório");
      return false;
    }

    // Validar tipo de arquivo
    if (documentFile && !documentFile.type.includes('pdf')) {
      toast.error("Erro de Validação: Apenas arquivos PDF são aceitos");
      return false;
    }

    // Validar tamanho do arquivo (10MB)
    if (documentFile && documentFile.size > 10 * 1024 * 1024) {
      toast.error("Erro de Validação: O arquivo deve ter no máximo 10MB");
      return false;
    }

    // Validar CRM
    const crmPattern = /^CRM\/[A-Z]{2}\s\d+$/;
    if (!crmPattern.test(formData.crmMedico)) {
      toast.error("Erro de Validação: CRM deve estar no formato: CRM/UF NÚMERO (ex: CRM/SP 123456)");
      return false;
    }

    // Validar restrições para "apto com restrições"
    if (formData.resultadoGeral === 'apto_com_restricoes' && !formData.restricoesMedicas) {
      toast.error("Erro de Validação: Restrições médicas são obrigatórias quando o resultado é 'Apto com Restrições'");
      return false;
    }

    return true;
  };

  // Submeter formulário
  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Limpar campos vazios antes de enviar
      const asoData = {
        ...formData,
        identificador: identifier,
        // Garantir que campos de data vazios sejam null
        dataValidade: formData.dataValidade || null,
        proximoExame: formData.proximoExame || null,
        restricoesMedicas: formData.restricoesMedicas || null,
        observacoesMedicas: formData.observacoesMedicas || null,
        clinicaLocal: formData.clinicaLocal || null,
        // Incluir exames selecionados
        exams: selectedExams.map(examId => ({ examTypeId: examId }))
      };

      console.log(`🔍 [${isEditing ? 'EDIT' : 'CREATE'} ASO MODAL] Dados do formulário:`, asoData);
      console.log(`🔍 [${isEditing ? 'EDIT' : 'CREATE'} ASO MODAL] Exames selecionados:`, selectedExams);
      console.log(`🔍 [${isEditing ? 'EDIT' : 'CREATE'} ASO MODAL] Exames formatados:`, asoData.exams);
      console.log(`🔍 [${isEditing ? 'EDIT' : 'CREATE'} ASO MODAL] Arquivo:`, documentFile);

      let response;
      if (isEditing) {
        response = await asoService.updateASO(editingASO.id, asoData, documentFile);
      } else {
        response = await asoService.createASO(asoData, documentFile);
      }

      if (response.success) {
        toast.success(`ASO ${isEditing ? 'atualizado' : 'cadastrado'} com sucesso!`);
        onSuccess();
        handleClose();
      }
    } catch (error) {
      console.error(`❌ [${isEditing ? 'EDIT' : 'CREATE'} ASO MODAL] Erro ao ${isEditing ? 'atualizar' : 'criar'} ASO:`, error);
      console.error(`❌ [${isEditing ? 'EDIT' : 'CREATE'} ASO MODAL] Detalhes do erro:`, error.response?.data);
      toast.error(error.response?.data?.message || `Erro ao ${isEditing ? 'atualizar' : 'cadastrar'} ASO`);
    } finally {
      setLoading(false);
    }
  };

  // Fechar modal
  const handleClose = () => {
    // Resetar formulário apenas se não estiver editando
    if (!isEditing) {
      setFormData({
        employeeId: '',
        tipoASO: '',
        dataRealizacao: '',
        dataValidade: '',
        medicoResponsavel: '',
        crmMedico: '',
        clinicaLocal: '',
        resultadoGeral: '',
        restricoesMedicas: '',
        observacoesMedicas: '',
        proximoExame: ''
      });
      setDocumentFile(null);
      setSelectedExams([]);
      setAvailableExams([]);
      setStep(1);
      setIdentifier('');
    }
    onClose();
  };

  // Labels dos campos
  const getFieldLabel = (field) => {
    const labels = {
      tipoASO: 'Tipo de ASO',
      dataRealizacao: 'Data de Realização',
      medicoResponsavel: 'Médico Responsável',
      crmMedico: 'CRM do Médico',
      resultadoGeral: 'Resultado Geral'
    };
    return labels[field] || field;
  };

  // Calcular data de validade baseada no tipo de ASO
  const calculateValidityDate = (realizacao, tipo) => {
    if (!realizacao || tipo === 'demissional') return '';
    
    const date = new Date(realizacao);
    const months = tipo === 'periodico' ? 12 : 24; // Periódico: 1 ano, outros: 2 anos
    date.setMonth(date.getMonth() + months);
    
    return date.toISOString().split('T')[0];
  };

  // Atualizar data de validade quando tipo ou data de realização mudar
  useEffect(() => {
    if (formData.dataRealizacao && formData.tipoASO) {
      const validityDate = calculateValidityDate(formData.dataRealizacao, formData.tipoASO);
      handleInputChange('dataValidade', validityDate);
    }
  }, [formData.dataRealizacao, formData.tipoASO]);

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Stethoscope className="h-5 w-5 text-[#1D493C]" />
            <span>{isEditing ? 'Editar Atestado de Saúde Ocupacional' : 'Novo Atestado de Saúde Ocupacional'}</span>
            {isEditing && editingASO && (
              <Badge variant="outline" className="font-mono">{editingASO.identificador}</Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Informações do Colaborador */}
        <Card className="border-l-4 border-l-[#1D493C]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center space-x-2">
              <User className="h-4 w-4" />
              <span>Colaborador</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-center space-x-4">
              <div>
                <p className="font-medium">{employee?.name}</p>
                <p className="text-sm text-gray-500">Mat: {employee?.matricula}</p>
              </div>
              <div className="flex space-x-2">
                <Badge variant="outline">{employee?.function?.name}</Badge>
                <Badge variant="secondary">{employee?.sector?.name}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Identificador do ASO */}
        <div className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
          <FileText className="h-4 w-4 text-[#1D493C]" />
          <span className="text-sm font-medium">Identificador:</span>
          <Badge variant="outline" className="font-mono">{identifier}</Badge>
        </div>

        {/* Formulário */}
        <div className="space-y-6">
          {/* Dados Básicos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tipoASO">Tipo de ASO *</Label>
              <Select value={formData.tipoASO} onValueChange={(value) => handleInputChange('tipoASO', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admissional">Admissional</SelectItem>
                  <SelectItem value="periodico">Periódico</SelectItem>
                  <SelectItem value="retorno_trabalho">Retorno ao Trabalho</SelectItem>
                  <SelectItem value="mudanca_funcao">Mudança de Função</SelectItem>
                  <SelectItem value="demissional">Demissional</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dataRealizacao">Data de Realização *</Label>
              <Input
                id="dataRealizacao"
                type="date"
                value={formData.dataRealizacao}
                onChange={(e) => handleInputChange('dataRealizacao', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dataValidade">Data de Validade</Label>
              <Input
                id="dataValidade"
                type="date"
                value={formData.dataValidade}
                onChange={(e) => handleInputChange('dataValidade', e.target.value)}
                disabled={formData.tipoASO === 'demissional'}
              />
              {formData.tipoASO === 'demissional' && (
                <p className="text-xs text-gray-500">ASO demissional não possui data de validade</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="resultadoGeral">Resultado Geral *</Label>
              <Select value={formData.resultadoGeral} onValueChange={(value) => handleInputChange('resultadoGeral', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o resultado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="apto">Apto</SelectItem>
                  <SelectItem value="inapto">Inapto</SelectItem>
                  <SelectItem value="apto_com_restricoes">Apto com Restrições</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Dados do Médico */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center space-x-2">
              <Stethoscope className="h-4 w-4" />
              <span>Dados do Médico</span>
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="medicoResponsavel">Médico Responsável *</Label>
                <Input
                  id="medicoResponsavel"
                  value={formData.medicoResponsavel}
                  onChange={(e) => handleInputChange('medicoResponsavel', e.target.value)}
                  placeholder="Nome completo do médico"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="crmMedico">CRM do Médico *</Label>
                <Input
                  id="crmMedico"
                  value={formData.crmMedico}
                  onChange={(e) => handleInputChange('crmMedico', e.target.value)}
                  placeholder="CRM/UF NÚMERO (ex: CRM/SP 123456)"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="clinicaLocal">Clínica/Local</Label>
                <Input
                  id="clinicaLocal"
                  value={formData.clinicaLocal}
                  onChange={(e) => handleInputChange('clinicaLocal', e.target.value)}
                  placeholder="Nome da clínica ou local do exame"
                />
              </div>
            </div>
          </div>

          {/* Restrições Médicas (se apto com restrições) */}
          {formData.resultadoGeral === 'apto_com_restricoes' && (
            <div className="space-y-2">
              <Label htmlFor="restricoesMedicas">Restrições Médicas *</Label>
              <Textarea
                id="restricoesMedicas"
                value={formData.restricoesMedicas}
                onChange={(e) => handleInputChange('restricoesMedicas', e.target.value)}
                placeholder="Descreva as restrições médicas específicas..."
                rows={3}
              />
            </div>
          )}

          {/* Observações */}
          <div className="space-y-2">
            <Label htmlFor="observacoesMedicas">Observações Médicas</Label>
            <Textarea
              id="observacoesMedicas"
              value={formData.observacoesMedicas}
              onChange={(e) => handleInputChange('observacoesMedicas', e.target.value)}
              placeholder="Observações adicionais do médico..."
              rows={3}
            />
          </div>

          {/* Exames Realizados */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-[#1D493C]" />
              <Label className="text-base font-semibold">Exames Realizados *</Label>
            </div>

            {loadingExams ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-gray-500">Carregando exames do PCMSO...</div>
              </div>
            ) : availableExams.length > 0 ? (
              <div className="space-y-3">
                <div className="text-sm text-gray-600">
                  Selecione os exames que foram efetivamente realizados neste ASO:
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto border rounded-lg p-4">
                  {availableExams.map((exam) => (
                    <div key={exam.examType.id} className="flex items-start space-x-3">
                      <Checkbox
                        id={`exam-${exam.examType.id}`}
                        checked={selectedExams.includes(exam.examType.id)}
                        onCheckedChange={() => handleExamToggle(exam.examType.id)}
                      />
                      <div className="grid gap-1.5 leading-none">
                        <Label
                          htmlFor={`exam-${exam.examType.id}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                          {exam.examType.nome}
                        </Label>
                        {exam.examType.descricao && (
                          <p className="text-xs text-gray-500">
                            {exam.examType.descricao}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <Badge variant="outline" className="text-xs">
                            {exam.examType.categoria}
                          </Badge>
                          {exam.obrigatorio && (
                            <Badge variant="destructive" className="text-xs">
                              Obrigatório
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {selectedExams.length > 0 && (
                  <div className="text-sm text-green-600">
                    ✓ {selectedExams.length} exame(s) selecionado(s)
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Stethoscope className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">Nenhum exame encontrado no PCMSO para este colaborador</p>
                <p className="text-xs mt-1">Verifique se existe um PCMSO ativo para a unidade</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Upload de Documento ASO */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center space-x-2">
              <FileText className="h-4 w-4" />
              <span>Documento ASO</span>
            </h3>

            <div className="space-y-2">
              <Label htmlFor="documento">
                Arquivo PDF do ASO {isEditing ? '(opcional - manterá o arquivo atual se não enviado)' : '*'}
              </Label>
              <div className="flex items-center space-x-2">
                <Input
                  id="documento"
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setDocumentFile(e.target.files[0])}
                  className="flex-1"
                />
                <Upload className="h-4 w-4 text-gray-400" />
              </div>
              <p className="text-xs text-gray-500">
                Arquivo PDF com o ASO assinado pelo médico responsável (máximo 10MB)
                {isEditing && ' - Deixe em branco para manter o arquivo atual'}
              </p>

              {documentFile && (
                <div className="flex items-center space-x-2 p-2 bg-green-50 border border-green-200 rounded-md">
                  <FileText className="h-4 w-4 text-green-600" />
                  <span className="text-sm text-green-700">{documentFile.name}</span>
                  <Badge variant="outline" className="text-xs">
                    {(documentFile.size / 1024 / 1024).toFixed(2)} MB
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Botões */}
        <div className="flex justify-end space-x-2 pt-4 border-t">
          <Button variant="outline" onClick={handleClose} disabled={loading}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading}
            className="bg-[#1D493C] hover:bg-[#1D493C]/90"
          >
            {loading ? 'Salvando...' : 'Salvar ASO'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreateASOModal;
