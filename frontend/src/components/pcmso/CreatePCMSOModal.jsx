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
  Trash2,
  Plus,
  Edit
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import api, { setPCMSOModalLoading } from "@/services/api";
import pcmsoService from "@/services/pcmso.service";
import { useAuth } from "@/context/AuthContext";
import { useUnit } from "@/context/UnitContext";
import ExamConfigurationPanel from "./ExamConfigurationPanel";
import { trace } from "@/lib/trace";

const CreatePCMSOModal = ({ open, onClose, onSuccess, pgr, editingPCMSO = null }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [documentFile, setDocumentFile] = useState(null);
  const [nextIdentifier, setNextIdentifier] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { selectedUnit } = useUnit();

  // Log de debug removido para evitar loop infinito

  // Estado do formulário
  const [formData, setFormData] = useState({
    identificador: '',
    dataElaboracao: '',
    dataValidade: '', // ADICIONADO: Campo obrigatório que estava faltando
    responsavelTecnico: '',
    cargoResponsavel: 'Médico do Trabalho',
    crmResponsavel: '',
    observacoes: '',
    totalColaboradores: 0,
    periodicidadeExames: 'anual',
    dataProximaRevisao: ''
  });

  // Estado para múltiplos exames por setor e função
  const [examsPorSetor, setExamsPorSetor] = useState({});
  const [examsPorFuncao, setExamsPorFuncao] = useState({});
  const [examTypes, setExamTypes] = useState([]);
  const [loadingExamTypes, setLoadingExamTypes] = useState(false);
  const [canSubmit, setCanSubmit] = useState(true); // ✅ CORREÇÃO: Sempre permitir submit

  // Função para resetar formulário
  const resetForm = () => {
    setCurrentStep(1);
    setFormData({
      identificador: '',
      dataElaboracao: '',
      dataValidade: '',
      responsavelTecnico: '',
      cargoResponsavel: 'Médico do Trabalho',
      crmResponsavel: '',
      observacoes: '',
      totalColaboradores: 0,
      periodicidadeExames: 'anual',
      dataProximaRevisao: ''
    });
    setExamsPorSetor({});
    setExamsPorFuncao({});
    setDocumentFile(null);
  };

  // Reset quando modal fechar
  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  // Carregar tipos de exames uma única vez
  const loadExamTypes = async () => {
    try {
      setLoadingExamTypes(true);
      const response = await api.get('/exam-types');
      const examTypesData = response.data.data || [];

      // Remover duplicatas baseado no nome
      const uniqueExamTypes = examTypesData.filter((exam, index, self) =>
        index === self.findIndex(e => e.nome === exam.nome)
      );

      setExamTypes(uniqueExamTypes);
    } catch (error) {
      console.error('Erro ao buscar tipos de exames:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os tipos de exames",
        variant: "destructive",
      });
    } finally {
      setLoadingExamTypes(false);
    }
  };

  // Inicializar dados quando modal abrir
  useEffect(() => {
    if (open) {
      loadExamTypes(); // Carregar tipos de exames uma única vez
      if (editingPCMSO) {
        // MODO EDIÇÃO: Carregar dados do PCMSO existente
        console.log('🔧 [PCMSO] Modo EDIÇÃO - Carregando dados:', editingPCMSO);
        loadPCMSOData(editingPCMSO.id);
      } else {
        // MODO CRIAÇÃO: Não herdar data de validade do PGR
        console.log('🔧 [PCMSO] Modo CRIAÇÃO - Data de validade será definida pelo usuário');
      }
    }
  }, [open, editingPCMSO, pgr?.dataValidade]);

  // Função para carregar dados do PCMSO em edição
  const loadPCMSOData = async (pcmsoId) => {
    try {
      setLoading(true);
      console.log('🔍 [PCMSO] Carregando dados para edição, ID:', pcmsoId);

      const response = await pcmsoService.getPCMSOById(pcmsoId);
      const pcmsoData = response.data;

      console.log('📋 [PCMSO] Dados carregados:', pcmsoData);

      // Preencher formulário com dados existentes
      setFormData({
        identificador: pcmsoData.identificador || '',
        dataElaboracao: pcmsoData.dataElaboracao ? pcmsoData.dataElaboracao.split('T')[0] : '',
        dataValidade: pcmsoData.dataValidade ? pcmsoData.dataValidade.split('T')[0] : '',
        responsavelTecnico: pcmsoData.responsavelTecnico || '',
        cargoResponsavel: pcmsoData.cargoResponsavel || 'Médico do Trabalho',
        crmResponsavel: pcmsoData.crmResponsavel || '',
        observacoes: pcmsoData.observacoes || '',
        totalColaboradores: pcmsoData.totalColaboradores || 0,
        periodicidadeExames: pcmsoData.periodicidadeExames || 'anual',
        dataProximaRevisao: pcmsoData.dataProximaRevisao ? pcmsoData.dataProximaRevisao.split('T')[0] : ''
      });

      // Carregar exames por setor (backend retorna como sectorExams)
      if (pcmsoData.sectorExams && Array.isArray(pcmsoData.sectorExams)) {
        const examsBySector = {};
        pcmsoData.sectorExams.forEach(exam => {
          if (!examsBySector[exam.sectorId]) {
            examsBySector[exam.sectorId] = [];
          }
          examsBySector[exam.sectorId].push({
            examTypeId: exam.examTypeId,
            nome: exam.examType?.nome,
            periodicidade: exam.periodicidade,
            obrigatorio: exam.obrigatorio,
            tiposASO: exam.tiposASOAplicaveis || ['admissional', 'periodico', 'demissional'],
            observacoes: exam.observacoes
          });
        });
        setExamsPorSetor(examsBySector);
        console.log('✅ [PCMSO] Exames por setor carregados:', examsBySector);
      } else {
        console.log('⚠️ [PCMSO] Nenhum exame por setor encontrado');
        setExamsPorSetor({});
      }

      // Carregar exames por função (backend retorna como functionExams)
      if (pcmsoData.functionExams && Array.isArray(pcmsoData.functionExams)) {
        const examsByFunction = {};
        pcmsoData.functionExams.forEach(exam => {
          if (!examsByFunction[exam.functionId]) {
            examsByFunction[exam.functionId] = [];
          }
          examsByFunction[exam.functionId].push({
            examTypeId: exam.examTypeId,
            nome: exam.examType?.nome,
            periodicidade: exam.periodicidade,
            obrigatorio: exam.obrigatorio,
            tiposASO: exam.tiposASOAplicaveis || ['admissional', 'periodico', 'demissional'],
            observacoes: exam.observacoes
          });
        });
        setExamsPorFuncao(examsByFunction);
        console.log('✅ [PCMSO] Exames por função carregados:', examsByFunction);
      } else {
        console.log('⚠️ [PCMSO] Nenhum exame por função encontrado');
        setExamsPorFuncao({});
      }

    } catch (error) {
      console.error('❌ [PCMSO] Erro ao carregar dados:', error);
      toast({
        variant: "destructive",
        title: "Erro ao carregar dados",
        description: "Não foi possível carregar os dados do PCMSO para edição."
      });
    } finally {
      setLoading(false);
    }
  };

  // Funções para gerenciar exames por setor
  const handleSectorExamsChange = (sectorId, exams) => {
    setExamsPorSetor(prev => ({
      ...prev,
      [sectorId]: exams
    }));
  };

  // Funções para gerenciar exames por função
  const handleFunctionExamsChange = (functionId, exams) => {
    setExamsPorFuncao(prev => ({
      ...prev,
      [functionId]: exams
    }));
  };

  // Carregar próximo identificador quando modal abrir
  useEffect(() => {
    if (open && pgr) {
      console.log('🔍 [PCMSO MODAL] PGR recebido:', {
        id: pgr.id,
        identificador: pgr.identificador,
        pgrFunctionsCount: pgr.pgrFunctions?.length || 0,
        pgrFunctions: pgr.pgrFunctions,
        hasValidFunctions: pgr.pgrFunctions?.some(pf => pf.function && pf.sector)
      });

      loadNextIdentifier();
      // Herdar dados do PGR (CORRIGIDO: Não herdar responsavelTecnico)
      setFormData(prev => ({
        ...prev,
        dataElaboracao: new Date().toISOString().split('T')[0],
        responsavelTecnico: '', // ✅ CORRIGIDO: Campo vazio para médico
        cargoResponsavel: 'Médico do Trabalho', // Fixar para médico
        totalColaboradores: pgr.totalExpostos || 0
      }));
      // Limpar exames ao abrir modal
      setExamsPorSetor({});
      setExamsPorFuncao({});
    }
  }, [open, pgr]);



  // Funções de navegação
  const nextStep = () => {
    console.log('🔍 [PCMSO] nextStep chamado', { currentStep, nextStep: currentStep + 1 });
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);

      // ✅ CORREÇÃO: Remover delay desnecessário
      if (currentStep + 1 === 3) {
        console.log('🔍 [PCMSO] Chegou na etapa 3 - submit habilitado');
        setCanSubmit(true);
      }
    }
  };

  const prevStep = () => {
    console.log('🔍 [PCMSO] prevStep chamado', { currentStep, prevStep: currentStep - 1 });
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

  // Funções para gerenciar exames por setor e função


  const handleSubmit = async (e) => {
    e?.preventDefault();

    // PROTEÇÃO: Só permitir submit na etapa 3 E após delay E com click manual
    if (currentStep !== 3) {
      console.error('🚨 [PCMSO] handleSubmit bloqueado - não está na etapa 3!', { currentStep });
      return;
    }

    // ✅ CORREÇÃO: Simplificar validações - remover verificações desnecessárias
    console.log('🔍 [PCMSO] Iniciando submit - etapa:', currentStep, 'canSubmit:', canSubmit);

    const isEditing = !!editingPCMSO;
    const mode = isEditing ? 'EDIÇÃO' : 'CRIAÇÃO';

    // Para edição, não precisamos do PGR obrigatoriamente
    if (!isEditing && !pgr) {
      console.error('❌ [PCMSO] PGR não encontrado para criação');
      toast({
        title: "Erro",
        description: "PGR não encontrado",
        variant: "destructive",
      });
      return;
    }

    // Validar dados
    const validationData = isEditing
      ? { ...formData, id: editingPCMSO.id }
      : { ...formData, pgrId: pgr.id };

    const validation = pcmsoService.validatePCMSOData(validationData, isEditing);

    if (!validation.isValid) {
      console.error('❌ [PCMSO] Validação falhou:', validation.errors);
      toast({
        title: "Erro de Validação",
        description: validation.errors.join(', '),
        variant: "destructive",
      });
      return;
    }

    try {
      console.log(`🚀 [PCMSO] Iniciando ${isEditing ? 'edição' : 'criação'}...`);

      // ✅ CORREÇÃO EMERGENCIAL: Desabilitar interceptor durante salvamento PCMSO
      setPCMSOModalLoading(true);

      // ✅ CORREÇÃO EMERGENCIAL: Timeout de segurança para resetar flag
      setTimeout(() => {
        console.log('🔧 [PCMSO] Timeout de segurança - resetando flag PCMSO modal');
        setPCMSOModalLoading(false);
      }, 30000); // 30 segundos

      setLoading(true);

      // Preparar dados para envio
      const pcmsoData = {
        ...formData,
        examsPorSetor: examsPorSetor, // Incluir exames por setor
        examsPorFuncao: examsPorFuncao // Incluir exames por função
      };

      // Adicionar dados específicos do modo
      if (isEditing) {
        pcmsoData.id = editingPCMSO.id;
      } else {
        pcmsoData.pgrId = pgr.id;
        pcmsoData.companyId = pgr.companyId;
        pcmsoData.unitId = pgr.unitId;
        pcmsoData.dataValidade = formData.dataValidade; // Usar data definida pelo usuário
      }

      console.log(`🔍 [${isEditing ? 'EDIT' : 'CREATE'} PCMSO] Dados preparados:`, pcmsoData);
      console.log(`🔍 [${isEditing ? 'EDIT' : 'CREATE'} PCMSO] Enviando dados:`, {
        id: isEditing ? editingPCMSO.id : undefined,
        pgrId: isEditing ? undefined : pgr.id,
        identificador: formData.identificador,
        hasDocument: !!documentFile
      });

      // ✅ CORREÇÃO: Log detalhado do payload JSON para debug
      console.log(`🔍 [${isEditing ? 'EDIT' : 'CREATE'} PCMSO] Payload JSON completo:`, JSON.stringify(pcmsoData, null, 2));
      console.log(`🔍 [${isEditing ? 'EDIT' : 'CREATE'} PCMSO] examsPorSetor:`, JSON.stringify(examsPorSetor, null, 2));
      console.log(`🔍 [${isEditing ? 'EDIT' : 'CREATE'} PCMSO] examsPorFuncao:`, JSON.stringify(examsPorFuncao, null, 2));



      // Salvar dados enviados para debug
      localStorage.setItem('lastPCMSOUpdate', JSON.stringify({
        timestamp: new Date().toISOString(),
        pcmsoId: isEditing ? editingPCMSO.id : 'novo',
        examsPorSetor: examsPorSetor,
        examsPorFuncao: examsPorFuncao,
        totalSetores: Object.keys(examsPorSetor).length,
        totalFuncoes: Object.keys(examsPorFuncao).length
      }));

      let response;
      if (isEditing) {
        console.log('📤 [PCMSO] Chamando pcmsoService.updatePCMSO...');
        response = await pcmsoService.updatePCMSO(editingPCMSO.id, pcmsoData, documentFile);
      } else {
        console.log('📤 [PCMSO] Chamando pcmsoService.createPCMSO...');
        response = await pcmsoService.createPCMSO(pcmsoData, documentFile);
      }
      console.log('📥 [PCMSO] Resposta recebida:', response);

      if (response.success) {
        trace.info(`✅ [PCMSO] ${mode} bem-sucedido:`, response.data.identificador);

        // Mostra mensagem de sucesso ANTES de fechar
        toast({
          title: "Sucesso",
          description: `PCMSO ${response.data.identificador} ${isEditing ? 'atualizado' : 'criado'} com sucesso`,
        });

        // Resetar formulário apenas se for criação
        if (!isEditing) {
          setCurrentStep(1);
          setFormData({
            identificador: '',
            dataElaboracao: '',
            dataValidade: '', // ADICIONADO: Campo obrigatório
            responsavelTecnico: '',
            cargoResponsavel: 'Médico do Trabalho',
            crmResponsavel: '',
            observacoes: '',
            totalColaboradores: 0,
            periodicidadeExames: 'anual',
            dataProximaRevisao: ''
          });
          setExamsPorSetor({});
          setExamsPorFuncao({});
          setDocumentFile(null);
        }

        // Chamar callback de sucesso ANTES de fechar modal
        if (onSuccess) {
          onSuccess(response.data);
        }

        // ✅ CORREÇÃO: Fechar modal imediatamente após sucesso
        trace.info(`🔄 [PCMSO] Fechando modal após sucesso`);
        onClose();
      }
    } catch (error) {
      console.error('🚨 [PCMSO] ERRO CAPTURADO NO CATCH PRINCIPAL:', error);
      console.error('🚨 [PCMSO] Stack trace:', error.stack);
      trace.error(`❌ [PCMSO] Erro ao ${mode}:`, error.response?.data || error.message);
      console.error(`Erro ao ${isEditing ? 'editar' : 'criar'} PCMSO:`, error);

      // Verificar se é erro de PCMSO já existente
      if (error.response?.status === 409 && error.response?.data?.action === 'update') {
        trace.warn(`⚠️ [PCMSO] PCMSO já existe, carregando para edição`);
        console.log('🔄 [PCMSO] PCMSO já existe, carregando para edição...');

        const existingPCMSO = error.response.data.existingPCMSO;

        toast({
          title: "PCMSO já existe",
          description: `Carregando ${existingPCMSO.identificador} para edição...`,
          variant: "default",
        });

        // Carregar PCMSO existente para edição
        await loadPCMSOData(existingPCMSO.id);

        // Chamar callback de sucesso para recarregar a lista
        if (onSuccess) {
          onSuccess({ id: existingPCMSO.id, identificador: existingPCMSO.identificador });
        }

        // Fechar o modal após carregar para edição
        setIsEditing(true);
        trace.info(`🔄 [PCMSO] Fechando modal após fallback 409`);
        onClose();
        return;
      }

      // ✅ CORREÇÃO: Mostrar erro específico e NÃO fechar modal
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message || `Erro ao ${isEditing ? 'editar' : 'criar'} PCMSO`;

      toast({
        title: "Erro ao salvar PCMSO",
        description: errorMessage,
        variant: "destructive",
      });

      // ✅ CORREÇÃO: NÃO fechar modal em caso de erro - deixar usuário corrigir
      console.log('⚠️ [PCMSO] Modal permanece aberto para correção do erro');
    } finally {
      // ✅ CORREÇÃO EMERGENCIAL: Reabilitar interceptor após salvamento
      setPCMSOModalLoading(false);
      setLoading(false);
      trace.end();
    }
  };

  const handleClose = () => {
    console.log('🔍 [PCMSO] handleClose chamado', { loading, currentStep });
    if (!loading) {
      setCurrentStep(1);
      setFormData({
        identificador: '',
        dataElaboracao: '',
        dataValidade: '', // ADICIONADO: Campo obrigatório
        responsavelTecnico: '',
        cargoResponsavel: 'Médico do Trabalho',
        crmResponsavel: '',
        observacoes: '',
        totalColaboradores: 0,
        periodicidadeExames: 'anual',
        dataProximaRevisao: ''
      });
      setExamsPorSetor({});
      setExamsPorFuncao({});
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
              {editingPCMSO ? `Editar PCMSO - Etapa ${currentStep} de 3` : `Novo PCMSO - Etapa ${currentStep} de 3`}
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
          <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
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

                  />
                </div>
                <div>
                  <Label htmlFor="dataValidade">Data de Validade *</Label>
                  <Input
                    id="dataValidade"
                    type="date"
                    value={formData.dataValidade}
                    onChange={(e) => handleInputChange('dataValidade', e.target.value)}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">Defina a data de validade do PCMSO</p>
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

          {/* Etapa 2 - Definição de Exames por Setor e Função */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <Label className="text-base font-medium">Exames Médicos por Setor e Função</Label>
                <p className="text-sm text-gray-600 mt-1">Configure os exames obrigatórios baseados nos riscos ambientais (setores) e atividades específicas (funções)</p>
              </div>

              {/* SEÇÃO 1: EXAMES POR SETOR */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">Exames por Setor</h3>
                  <p className="text-sm text-gray-600">Baseados nos riscos ambientais de cada setor</p>
                </div>

                {pgr?.pgrFunctions && pgr.pgrFunctions.length > 0 ? (
                  <div className="space-y-4">
                    {(() => {
                      // Verificar se há dados válidos
                      if (!pgr.pgrFunctions || pgr.pgrFunctions.length === 0) {
                        return <div className="text-center py-4 text-gray-500">Nenhuma função/setor configurado no PGR</div>;
                      }

                      // Extrair todos os setores únicos das pgrFunctions
                      const setoresUnicos = pgr.pgrFunctions
                        .map(pf => pf.sector)
                        .filter(sector => sector && sector.id)
                        .reduce((acc, sector) => {
                          acc.set(sector.id, sector);
                          return acc;
                        }, new Map());

                      if (setoresUnicos.size === 0) {
                        return <div className="text-center py-4 text-gray-500">Nenhum setor válido encontrado no PGR</div>;
                      }

                      return Array.from(setoresUnicos.values()).map(sector => (
                        <ExamConfigurationPanel
                          key={sector.id}
                          title={`Exames para Setor: ${sector.name}`}
                          selectedExams={examsPorSetor[sector.id] || []}
                          onExamsChange={(exams) => handleSectorExamsChange(sector.id, exams)}
                          entityType="sector"
                          entityId={sector.id}
                          examTypes={examTypes}
                          loadingExamTypes={loadingExamTypes}
                          onExamTypesUpdate={setExamTypes}
                        />
                      ));
                    })()}
                  </div>
                ) : null}
              </div>

              {/* SEÇÃO 2: EXAMES POR FUNÇÃO */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">Exames por Função</h3>
                  <p className="text-sm text-gray-600">Baseados nas atividades específicas de cada função</p>
                </div>

                {pgr?.pgrFunctions && pgr.pgrFunctions.length > 0 ? (
                  <div className="space-y-4">
                    {pgr.pgrFunctions.map((pgrFunction, index) => (
                      <ExamConfigurationPanel
                        key={`${pgrFunction.functionId}-${pgrFunction.sectorId}-${index}`}
                        title={`Exames para Função: ${pgrFunction.function?.name} (${pgrFunction.sector?.name})`}
                        selectedExams={examsPorFuncao[pgrFunction.functionId] || []}
                        onExamsChange={(exams) => handleFunctionExamsChange(pgrFunction.functionId, exams)}
                        entityType="function"
                        entityId={pgrFunction.functionId}
                        examTypes={examTypes}
                        loadingExamTypes={loadingExamTypes}
                        onExamTypesUpdate={setExamTypes}
                      />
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

          </form>

          {/* Botões de navegação - FORA DO FORM */}
          <div className="flex items-center justify-between pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 1}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Anterior
            </Button>

            <div className="flex space-x-2">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancelar
              </Button>

              {currentStep < 3 ? (
                <Button type="button" onClick={nextStep}>
                  Próximo
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className={loading ? "opacity-50 cursor-not-allowed" : ""}
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Salvando PCMSO...
                    </>
                  ) : (
                    "Salvar PCMSO"
                  )}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>


    </div>
  );
};



export default CreatePCMSOModal;
