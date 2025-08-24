import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { X, FileText, Upload, Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import pgrService from "@/services/pgr.service";
import api from "@/services/api";
import sectorService from "@/services/sector.service";
import { getAllEquipment } from "@/services/epi.service";

const CreatePGRModal = ({ open, onClose, onSuccess, companyId }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [functions, setFunctions] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const [risks, setRisks] = useState([]);
  const { toast } = useToast();

  // Dados do formulário
  const [formData, setFormData] = useState({
    // Bloco 1 - Dados Gerais
    companyId: companyId || '',
    dataElaboracao: '',
    dataValidade: '',
    responsavelTecnico: '',
    cargoResponsavel: '',
    documento: null,
    
    // Bloco 2 - Estrutura do PGR
    functions: [], // Array de { functionId, sectorId, numeroColaboradores }
    risks: [],     // Array de { riskId, functionId, nivelRisco, medidasControle }
    equipments: [], // Array de { equipmentId, functionId, obrigatorio, observacoes }
    
    // Bloco 3 - Informações Complementares
    observacoes: '',
    dataProximaRevisao: ''
  });

  // Carregar dados necessários
  useEffect(() => {
    if (open) {
      loadInitialData();
    }
  }, [open]);

  const loadInitialData = async () => {
    try {
      const [functionsResponse, sectorsResponse, equipmentsData, risksData] = await Promise.all([
        api.get('/functions'),
        sectorService.getAllSectors(),
        getAllEquipment(),
        pgrService.getAllRisks()
      ]);

      setFunctions(functionsResponse.data.data || []);
      setSectors(sectorsResponse.data || []);
      setEquipments(equipmentsData || []);
      setRisks(risksData.data || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados necessários",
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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validar tipo de arquivo - APENAS PDF
      if (file.type !== 'application/pdf') {
        toast({
          title: "Erro",
          description: "Apenas arquivos PDF são permitidos",
          variant: "destructive",
        });
        // Limpar o input
        e.target.value = '';
        return;
      }

      // Validar tamanho (10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "Erro",
          description: "O arquivo deve ter no máximo 10MB",
          variant: "destructive",
        });
        // Limpar o input
        e.target.value = '';
        return;
      }

      setFormData(prev => ({
        ...prev,
        documento: file
      }));
    }
  };

  const handleRemoveFile = () => {
    setFormData(prev => ({
      ...prev,
      documento: null
    }));
    // Limpar o input file
    const fileInput = document.getElementById('documento');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const addFunction = () => {
    setFormData(prev => ({
      ...prev,
      functions: [...prev.functions, { functionId: '', sectorId: '', numeroColaboradores: 0 }]
    }));
  };

  const removeFunction = (index) => {
    setFormData(prev => ({
      ...prev,
      functions: prev.functions.filter((_, i) => i !== index)
    }));
  };

  const updateFunction = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      functions: prev.functions.map((func, i) => 
        i === index ? { ...func, [field]: value } : func
      )
    }));
  };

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

  const handleSubmit = async () => {
    try {
      setLoading(true);

      // Validações básicas
      if (!formData.dataElaboracao || !formData.dataValidade || !formData.responsavelTecnico || !formData.cargoResponsavel) {
        toast({
          title: "Erro",
          description: "Preencha todos os campos obrigatórios",
          variant: "destructive",
        });
        return;
      }

      // Preparar dados para envio
      const pgrData = {
        companyId: formData.companyId,
        dataElaboracao: formData.dataElaboracao,
        dataValidade: formData.dataValidade,
        responsavelTecnico: formData.responsavelTecnico,
        cargoResponsavel: formData.cargoResponsavel,
        observacoes: formData.observacoes,
        dataProximaRevisao: formData.dataProximaRevisao,
        functions: formData.functions.filter(f => f.functionId && f.sectorId),
        risks: formData.risks,
        equipments: formData.equipments
      };

      await pgrService.createPGR(pgrData, formData.documento);

      toast({
        title: "Sucesso",
        description: "PGR criado com sucesso",
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Erro ao criar PGR:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Não foi possível criar o PGR",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <Card className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto mx-4">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Novo PGR - Etapa {currentStep} de 3
            </CardTitle>
            <CardDescription>
              {currentStep === 1 && "Dados gerais do PGR"}
              {currentStep === 2 && "Estrutura do PGR (funções, riscos e EPIs)"}
              {currentStep === 3 && "Informações complementares"}
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-6">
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

          {/* Etapa 1 - Dados Gerais */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <Label htmlFor="dataValidade">Data de Validade *</Label>
                  <Input
                    id="dataValidade"
                    type="date"
                    value={formData.dataValidade}
                    onChange={(e) => handleInputChange('dataValidade', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="responsavelTecnico">Responsável Técnico *</Label>
                  <Input
                    id="responsavelTecnico"
                    value={formData.responsavelTecnico}
                    onChange={(e) => handleInputChange('responsavelTecnico', e.target.value)}
                    placeholder="Nome do responsável técnico"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="cargoResponsavel">Cargo/Função do Responsável *</Label>
                  <Input
                    id="cargoResponsavel"
                    value={formData.cargoResponsavel}
                    onChange={(e) => handleInputChange('cargoResponsavel', e.target.value)}
                    placeholder="Ex: Engenheiro de Segurança do Trabalho"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="documento">Documento Digital (PDF)</Label>
                <div className="mt-2 space-y-3">
                  {!formData.documento ? (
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
                              {formData.documento.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {(formData.documento.size / 1024 / 1024).toFixed(2)} MB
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
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Etapa 2 - Estrutura do PGR */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Label className="text-base font-medium">Funções Previstas no PGR</Label>
                  <Button onClick={addFunction} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Função
                  </Button>
                </div>
                
                {formData.functions.map((func, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Função {index + 1}</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFunction(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label>Função</Label>
                        <Select
                          value={func.functionId}
                          onValueChange={(value) => updateFunction(index, 'functionId', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a função" />
                          </SelectTrigger>
                          <SelectContent>
                            {functions.map((f) => (
                              <SelectItem key={f.id} value={f.id}>
                                {f.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label>Setor</Label>
                        <Select
                          value={func.sectorId}
                          onValueChange={(value) => updateFunction(index, 'sectorId', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o setor" />
                          </SelectTrigger>
                          <SelectContent>
                            {sectors.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label>Nº Colaboradores</Label>
                        <Input
                          type="number"
                          min="0"
                          value={func.numeroColaboradores}
                          onChange={(e) => updateFunction(index, 'numeroColaboradores', parseInt(e.target.value) || 0)}
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                
                {formData.functions.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>Nenhuma função adicionada ainda.</p>
                    <p className="text-sm">Clique em "Adicionar Função" para começar.</p>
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
                  placeholder="Observações sobre o PGR..."
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="dataProximaRevisao">Data da Próxima Revisão Planejada</Label>
                <Input
                  id="dataProximaRevisao"
                  type="date"
                  value={formData.dataProximaRevisao}
                  onChange={(e) => handleInputChange('dataProximaRevisao', e.target.value)}
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Periodicidade prevista de atualização do PGR (opcional)
                </p>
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
              <Button variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              
              {currentStep < 3 ? (
                <Button onClick={nextStep}>
                  Próximo
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={loading}>
                  {loading ? "Salvando..." : "Salvar PGR"}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CreatePGRModal;
