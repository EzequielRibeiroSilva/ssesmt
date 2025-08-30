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
  CheckCircle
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
    periodicidadeExames: 'anual'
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

  // Carregar próximo identificador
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
      console.error('Erro ao carregar próximo identificador:', error);
    }
  };

  // Carregar próximo identificador quando modal abrir
  useEffect(() => {
    if (open && pgr) {
      loadNextIdentifier();
      initializeExamsByFunction();
      // Herdar dados do PGR (CORRIGIDO: Não herdar responsavelTecnico)
      setFormData(prev => ({
        ...prev,
        dataElaboracao: new Date().toISOString().split('T')[0],
        responsavelTecnico: '', // ✅ CORRIGIDO: Campo vazio para médico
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
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type === 'application/pdf') {
      setDocumentFile(file);
    } else {
      toast({
        title: "Erro",
        description: "Por favor, selecione apenas arquivos PDF.",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!pgr) {
      toast({
        title: "Erro",
        description: "PGR não encontrado.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Preparar dados para envio
      const pcmsoData = {
        ...formData,
        pgrId: pgr.id,
        companyId: pgr.companyId,
        unitId: pgr.unitId,
        dataValidade: pgr.dataValidade, // Herdar validade do PGR
        examsByFunction: examsByFunction // Incluir exames por função
      };

      // Validar dados
      const validation = await pcmsoService.validatePCMSOData(pcmsoData);
      if (!validation.isValid) {
        toast({
          title: "Erro de Validação",
          description: validation.errors.join(', '),
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Criar PCMSO
      const response = await pcmsoService.createPCMSO(pcmsoData, documentFile);

      if (response.success) {
        toast({
          title: "Sucesso",
          description: "PCMSO criado com sucesso!",
          variant: "default",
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
          periodicidadeExames: 'anual'
        });
        setExamsByFunction({});
        setDocumentFile(null);

        // Chamar callback de sucesso
        if (onSuccess) {
          onSuccess(response.data);
        }

        onClose();
      } else {
        throw new Error(response.message || 'Erro ao criar PCMSO');
      }
    } catch (error) {
      console.error('Erro ao criar PCMSO:', error);
      toast({
        title: "Erro",
        description: error.message || "Erro interno do servidor",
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
        periodicidadeExames: 'anual'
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
              Novo PCMSO - Etapa {currentStep} de 4
            </CardTitle>
            <CardDescription>
              {currentStep === 1 && "Dados administrativos do PCMSO"}
              {currentStep === 2 && "Definição de exames por função/setor"}
              {currentStep === 3 && "Configurações complementares"}
              {currentStep === 4 && "Revisão e finalização"}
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
              {[1, 2, 3, 4].map((step) => (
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
                    {step < currentStep ? <CheckCircle className="h-4 w-4" /> : step}
                  </div>
                  {step < 4 && (
                    <div className={`w-12 h-1 mx-2 ${
                      step < currentStep ? 'bg-gray-200' : 'bg-gray-200'
                    }`} style={{
                      backgroundColor: step < currentStep ? '#1D493C' : undefined
                    }} />
                  )}
                </div>
              ))}
            </div>

export default CreatePCMSOModal;
