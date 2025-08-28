import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  X,
  Stethoscope,
  Upload,
  Calendar,
  User,
  FileText,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Settings,
  CheckCircle,
  Trash2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import pcmsoService from "@/services/pcmso.service";
import { useAuth } from "@/context/AuthContext";
import { useUnit } from "@/context/UnitContext";

const CreatePCMSOModal = ({ open, onClose, onSuccess, pgr }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [documentFile, setDocumentFile] = useState(null);
  const [nextIdentifier, setNextIdentifier] = useState('');
  const { toast } = useToast();
  const { user } = useAuth();
  const { selectedUnit } = useUnit();

  // Estado do formulário
  const [formData, setFormData] = useState({
    identificador: '',
    dataElaboracao: '',
    responsavelTecnico: '',
    cargoResponsavel: 'Médico do Trabalho',
    crmResponsavel: '',
    observacoes: '',
    totalColaboradores: 0,
    periodicidadeExames: 'anual',
    dataProximaRevisao: ''
  });

  // Estado para exames por função
  const [examsByFunction, setExamsByFunction] = useState({});

  // Lista de exames médicos disponíveis
  const availableExams = [
    { id: 'admissional', name: 'Exame Admissional', required: true },
    { id: 'periodico', name: 'Exame Periódico', required: true },
    { id: 'retorno_trabalho', name: 'Retorno ao Trabalho', required: true },
    { id: 'mudanca_funcao', name: 'Mudança de Função', required: true },
    { id: 'demissional', name: 'Exame Demissional', required: true },
    { id: 'audiometria', name: 'Audiometria', required: false },
    { id: 'espirometria', name: 'Espirometria', required: false },
    { id: 'acuidade_visual', name: 'Acuidade Visual', required: false },
    { id: 'eletrocardiograma', name: 'Eletrocardiograma', required: false },
    { id: 'hemograma', name: 'Hemograma Completo', required: false },
    { id: 'glicemia', name: 'Glicemia de Jejum', required: false },
    { id: 'colesterol', name: 'Colesterol Total e Frações', required: false },
    { id: 'raio_x_torax', name: 'Raio-X de Tórax', required: false },
    { id: 'aso', name: 'Atestado de Saúde Ocupacional (ASO)', required: true }
  ];

  // Carregar próximo identificador quando modal abrir
  useEffect(() => {
    if (open && pgr) {
      loadNextIdentifier();
      initializeExamsByFunction();
      // Herdar dados do PGR
      setFormData(prev => ({
        ...prev,
        dataElaboracao: new Date().toISOString().split('T')[0],
        responsavelTecnico: pgr.responsavelTecnico || '',
        cargoResponsavel: 'Médico do Trabalho', // Fixar para médico
        totalColaboradores: pgr.totalExpostos || 0
      }));
    }
  }, [open, pgr]);

  // Inicializar exames por função baseado no PGR
  const initializeExamsByFunction = () => {
    if (pgr && pgr.pgrFunctions) {
      const initialExams = {};
      pgr.pgrFunctions.forEach(pgrFunction => {
        const functionId = pgrFunction.functionId;
        const functionName = pgrFunction.function?.name || 'Função não identificada';

        // Inicializar com exames obrigatórios marcados
        initialExams[functionId] = {
          functionName,
          selectedExams: availableExams
            .filter(exam => exam.required)
            .reduce((acc, exam) => {
              acc[exam.id] = {
                selected: true,
                periodicity: 'anual',
                observations: ''
              };
              return acc;
            }, {})
        };
      });
      setExamsByFunction(initialExams);
    }
  };

  // Funções de navegação
  const nextStep = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const loadNextIdentifier = async () => {
    try {
      const response = await pcmsoService.generateIdentifier();
      if (response.success) {
        setNextIdentifier(response.data.identifier);
        setFormData(prev => ({
          ...prev,
          identificador: response.data.identifier
        }));
      }
    } catch (error) {
      console.error('Erro ao gerar identificador:', error);
      toast({
        title: "Erro",
        description: "Não foi possível gerar identificador automático",
        variant: "destructive",
      });
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Manipular seleção de exames por função
  const handleExamSelection = (functionId, examId, checked) => {
    setExamsByFunction(prev => ({
      ...prev,
      [functionId]: {
        ...prev[functionId],
        selectedExams: {
          ...prev[functionId].selectedExams,
          [examId]: checked ? {
            selected: true,
            periodicity: 'anual',
            observations: ''
          } : undefined
        }
      }
    }));
  };

  // Atualizar periodicidade de exame
  const handleExamPeriodicityChange = (functionId, examId, periodicity) => {
    setExamsByFunction(prev => ({
      ...prev,
      [functionId]: {
        ...prev[functionId],
        selectedExams: {
          ...prev[functionId].selectedExams,
          [examId]: {
            ...prev[functionId].selectedExams[examId],
            periodicity
          }
        }
      }
    }));
  };

  // Atualizar observações de exame
  const handleExamObservationsChange = (functionId, examId, observations) => {
    setExamsByFunction(prev => ({
      ...prev,
      [functionId]: {
        ...prev[functionId],
        selectedExams: {
          ...prev[functionId].selectedExams,
          [examId]: {
            ...prev[functionId].selectedExams[examId],
            observations
          }
        }
      }
    }));
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validar tipo de arquivo
      if (file.type !== 'application/pdf') {
        toast({
          title: "Erro",
          description: "Apenas arquivos PDF são permitidos",
          variant: "destructive",
        });
        return;
      }

      // Validar tamanho (10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "Erro",
          description: "Arquivo muito grande. Máximo 10MB",
          variant: "destructive",
        });
        return;
      }

      setDocumentFile(file);
    }
  };

  const handleRemoveFile = () => {
    setDocumentFile(null);
    // Limpar o input file
    const fileInput = document.getElementById('documento');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!pgr) {
      toast({
        title: "Erro",
        description: "PGR não encontrado",
        variant: "destructive",
      });
      return;
    }

    // Validar dados
    const validation = pcmsoService.validatePCMSOData({
      ...formData,
      pgrId: pgr.id
    });

    if (!validation.isValid) {
      toast({
        title: "Erro de Validação",
        description: validation.errors.join(', '),
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      // Preparar dados para envio
      const pcmsoData = {
        ...formData,
        pgrId: pgr.id,
        companyId: pgr.companyId,
        unitId: pgr.unitId,
        dataValidade: pgr.dataValidade, // Herdar validade do PGR
        examsByFunction: examsByFunction // Incluir exames por função
      };

      console.log('🔍 [CREATE PCMSO] Enviando dados:', {
        pgrId: pgr.id,
        identificador: formData.identificador,
        hasDocument: !!documentFile
      });

      const response = await pcmsoService.createPCMSO(pcmsoData, documentFile);

      if (response.success) {
        toast({
          title: "Sucesso",
          description: `PCMSO ${response.data.identificador} criado com sucesso`,
        });

        // Resetar formulário
        setCurrentStep(1);
        setFormData({
          identificador: '',
          dataElaboracao: '',
          responsavelTecnico: '',
          cargoResponsavel: 'Médico do Trabalho',
          crmResponsavel: '',
          observacoes: '',
          totalColaboradores: 0,
          periodicidadeExames: 'anual',
          dataProximaRevisao: ''
        });
        setExamsByFunction({});
        setDocumentFile(null);

        // Chamar callback de sucesso
        if (onSuccess) {
          onSuccess(response.data);
        }

        onClose();
      }
    } catch (error) {
      console.error('Erro ao criar PCMSO:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao criar PCMSO",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setCurrentStep(1);
      setFormData({
        identificador: '',
        dataElaboracao: '',
        responsavelTecnico: '',
        cargoResponsavel: 'Médico do Trabalho',
        crmResponsavel: '',
        observacoes: '',
        totalColaboradores: 0,
        periodicidadeExames: 'anual',
        dataProximaRevisao: ''
      });
      setExamsByFunction({});
      setDocumentFile(null);
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={handleClose} />
      <Card className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto mx-4">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5" />
              Novo PCMSO - Etapa {currentStep} de 3
            </CardTitle>
            <CardDescription>
              {currentStep === 1 && "Dados gerais do PCMSO"}
              {currentStep === 2 && "Definição de exames por função"}
              {currentStep === 3 && "Informações complementares"}
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={loading}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Indicador de progresso */}
            <div className="flex items-center justify-center space-x-4 mb-6">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step === currentStep
                    ? 'text-white'
                    : step < currentStep
                      ? 'text-white'
                      : 'bg-gray-200 text-gray-600'
                }`} style={{
                  backgroundColor: step <= currentStep ? '#1D493C' : undefined
                }}>
                  {step}
                </div>
                {step < 3 && (
                  <div className={`w-12 h-1 mx-2 ${
                    step < currentStep ? 'bg-gray-200' : 'bg-gray-200'
                  }`} style={{
                    backgroundColor: step < currentStep ? '#1D493C' : undefined
                  }} />
                )}
              </div>
            ))}
          </div>

          {/* Etapa 1 - Dados Administrativos */}
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Informações do PGR Vinculado */}
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="h-4 w-4" style={{ color: '#1D493C' }} />
                  <span className="font-medium" style={{ color: '#1D493C' }}>PGR Vinculado</span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Identificador PGR:</span>
                    <span className="ml-2 font-medium">{pgr?.identificador}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Unidade/Filial:</span>
                    <span className="ml-2 font-medium">{pgr?.unit?.name || selectedUnit?.name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Validade do PGR:</span>
                    <span className="ml-2 font-medium">
                      {pgr?.dataValidade ? new Date(pgr.dataValidade).toLocaleDateString('pt-BR') : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Responsável PGR:</span>
                    <span className="ml-2 font-medium">{pgr?.responsavelTecnico}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Total Colaboradores:</span>
                    <span className="ml-2 font-medium">{pgr?.totalExpostos || 0}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Status:</span>
                    <span className="ml-2">
                      <Badge variant="default" style={{ backgroundColor: '#1D493C' }} className="text-xs">
                        Ativo
                      </Badge>
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-600">
                    O PCMSO herdará automaticamente a validade do PGR ({pgr?.dataValidade ? new Date(pgr.dataValidade).toLocaleDateString('pt-BR') : 'N/A'})
                  </span>
                </div>
              </div>

              {/* Dados Básicos */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Dados Básicos</h3>

                <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="identificador">Identificador PCMSO *</Label>
                  <Input
                    id="identificador"
                    value={formData.identificador}
                    onChange={(e) => handleInputChange('identificador', e.target.value)}
                    placeholder="Ex: PCMSO-2025-001"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">Gerado automaticamente, mas pode ser editado</p>
                </div>
                <div>
                  <Label htmlFor="periodicidadeExames">Periodicidade dos Exames *</Label>
                  <Select
                    value={formData.periodicidadeExames}
                    onValueChange={(value) => handleInputChange('periodicidadeExames', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="anual">Anual</SelectItem>
                      <SelectItem value="semestral">Semestral</SelectItem>
                      <SelectItem value="bienal">Bienal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dataElaboracao">Data de Elaboração *</Label>
                  <Input
                    id="dataElaboracao"
                    type="date"
                    value={formData.dataElaboracao}
                    onChange={(e) => handleInputChange('dataElaboracao', e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="dataValidade">Data de Validade (Herdada do PGR)</Label>
                  <Input
                    id="dataValidade"
                    type="date"
                    value={pgr?.dataValidade ? new Date(pgr.dataValidade).toISOString().split('T')[0] : ''}
                    disabled
                    className="bg-gray-50 text-gray-600"
                  />
                  <p className="text-xs text-gray-500 mt-1">Automaticamente herdada do PGR vinculado</p>
                </div>
              </div>
            </div>

              {/* Responsável Técnico */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Responsável Técnico (Médico)</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="responsavelTecnico">Nome do Médico Responsável *</Label>
                    <Input
                      id="responsavelTecnico"
                      value={formData.responsavelTecnico}
                      onChange={(e) => handleInputChange('responsavelTecnico', e.target.value)}
                      placeholder="Nome completo do médico"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="cargoResponsavel">Cargo/Função *</Label>
                    <Select
                      value={formData.cargoResponsavel}
                      onValueChange={(value) => handleInputChange('cargoResponsavel', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Médico do Trabalho">Médico do Trabalho</SelectItem>
                        <SelectItem value="Médico Coordenador">Médico Coordenador</SelectItem>
                        <SelectItem value="Médico Ocupacional">Médico Ocupacional</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="crmResponsavel">CRM *</Label>
                    <Input
                      id="crmResponsavel"
                      value={formData.crmResponsavel}
                      onChange={(e) => handleInputChange('crmResponsavel', e.target.value)}
                      placeholder="Ex: CRM/SP 123456"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">Formato: CRM/UF número</p>
                  </div>
                  <div>
                    <Label htmlFor="totalColaboradores">Total de Colaboradores (Herdado)</Label>
                    <Input
                      id="totalColaboradores"
                      type="number"
                      min="0"
                      value={formData.totalColaboradores}
                      onChange={(e) => handleInputChange('totalColaboradores', parseInt(e.target.value) || 0)}
                      className="bg-gray-50"
                    />
                    <p className="text-xs text-gray-500 mt-1">Valor herdado do PGR, pode ser ajustado</p>
                  </div>
                </div>

                {/* Upload de Documento */}
                <div>
                  <Label htmlFor="documento">Documento Digital (PDF)</Label>
                  <div className="mt-2 space-y-3">
                    {!documentFile ? (
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                        <Input
                          id="documento"
                          type="file"
                          accept=".pdf"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <label
                          htmlFor="documento"
                          className="cursor-pointer flex flex-col items-center space-y-2"
                        >
                          <Upload className="h-8 w-8 text-gray-400" />
                          <span className="text-sm font-medium text-gray-700">
                            Clique para selecionar um arquivo PDF
                          </span>
                          <span className="text-xs text-gray-500">
                            Máximo 10MB
                          </span>
                        </label>
                      </div>
                    ) : (
                      <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <FileText className="h-5 w-5 text-red-600" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {documentFile.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {(documentFile.size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleRemoveFile}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Etapa 2 - Definição de Exames por Função */}
          {currentStep === 2 && (
            <div className="space-y-8">

              {/* Exames por Função */}
              <div className="space-y-4">
                <Label className="text-base font-medium">Exames Médicos por Função</Label>

                {pgr?.pgrFunctions && pgr.pgrFunctions.length > 0 ? (
                  <div className="space-y-6">
                    {pgr.pgrFunctions.map((pgrFunction) => (
                      <div key={pgrFunction.functionId} className="border rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-4">
                          <h4 className="text-base font-medium">{pgrFunction.function?.name}</h4>
                          <Badge variant="outline">{pgrFunction.sector?.name}</Badge>
                        </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {availableExams.map((exam) => {
                          const isSelected = examsByFunction[pgrFunction.functionId]?.selectedExams?.[exam.id]?.selected;
                          const periodicity = examsByFunction[pgrFunction.functionId]?.selectedExams?.[exam.id]?.periodicity || 'anual';

                          return (
                            <div key={exam.id} className="flex items-start space-x-3 p-3 border rounded-lg">
                              <Checkbox
                                id={`${pgrFunction.functionId}-${exam.id}`}
                                checked={isSelected || false}
                                onCheckedChange={(checked) => handleExamSelection(pgrFunction.functionId, exam.id, checked)}
                                disabled={exam.required}
                              />
                              <div className="flex-1 space-y-2">
                                <div className="flex items-center gap-2">
                                  <Label
                                    htmlFor={`${pgrFunction.functionId}-${exam.id}`}
                                    className={`text-sm font-medium ${exam.required ? 'text-red-600' : ''}`}
                                  >
                                    {exam.name}
                                  </Label>
                                  {exam.required && (
                                    <Badge variant="destructive" className="text-xs">Obrigatório</Badge>
                                  )}
                                </div>

                                {isSelected && (
                                  <Select
                                    value={periodicity}
                                    onValueChange={(value) => handleExamPeriodicityChange(pgrFunction.functionId, exam.id, value)}
                                  >
                                    <SelectTrigger className="h-8">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="anual">Anual</SelectItem>
                                      <SelectItem value="semestral">Semestral</SelectItem>
                                      <SelectItem value="trimestral">Trimestral</SelectItem>
                                      <SelectItem value="admissional">Apenas Admissional</SelectItem>
                                      <SelectItem value="demissional">Apenas Demissional</SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-600">Nenhuma função encontrada no PGR vinculado</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Etapa 3 - Informações Complementares */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="observacoes">Observações Gerais</Label>
                <Textarea
                  id="observacoes"
                  value={formData.observacoes}
                  onChange={(e) => handleInputChange('observacoes', e.target.value)}
                  placeholder="Observações sobre o PCMSO..."
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="dataProximaRevisao">Data da Próxima Revisão Planejada</Label>
                <Input
                  id="dataProximaRevisao"
                  type="date"
                  value={formData.dataProximaRevisao || ''}
                  onChange={(e) => handleInputChange('dataProximaRevisao', e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Botões de navegação */}
          <div className="flex items-center justify-between pt-6 border-t">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 1}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Anterior
            </Button>

            <div className="flex space-x-2">
              <Button variant="outline" onClick={handleClose}>
                Cancelar
              </Button>

              {currentStep < 3 ? (
                <Button onClick={nextStep}>
                  Próximo
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={loading}>
                  {loading ? "Salvando..." : "Salvar PCMSO"}
                </Button>
              )}
            </div>
          </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default CreatePCMSOModal;
