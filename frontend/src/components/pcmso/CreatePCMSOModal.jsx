import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X, Stethoscope, Upload, Calendar, User, FileText, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import pcmsoService from "@/services/pcmso.service";
import { useAuth } from "@/context/AuthContext";
import { useUnit } from "@/context/UnitContext";

const CreatePCMSOModal = ({ open, onClose, onSuccess, pgr }) => {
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
    dataValidade: '',
    responsavelTecnico: '',
    cargoResponsavel: '',
    crmResponsavel: '',
    observacoes: '',
    dataProximaRevisao: '',
    totalColaboradores: 0,
    periodicidadeExames: 'anual'
  });

  // Carregar próximo identificador quando modal abrir
  useEffect(() => {
    if (open && pgr) {
      loadNextIdentifier();
      // Herdar dados do PGR
      setFormData(prev => ({
        ...prev,
        dataElaboracao: new Date().toISOString().split('T')[0],
        dataValidade: pgr.dataValidade ? new Date(pgr.dataValidade).toISOString().split('T')[0] : '',
        responsavelTecnico: pgr.responsavelTecnico || '',
        cargoResponsavel: pgr.cargoResponsavel || '',
        totalColaboradores: pgr.totalExpostos || 0
      }));
    }
  }, [open, pgr]);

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
        unitId: pgr.unitId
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
        setFormData({
          identificador: '',
          dataElaboracao: '',
          dataValidade: '',
          responsavelTecnico: '',
          cargoResponsavel: '',
          crmResponsavel: '',
          observacoes: '',
          dataProximaRevisao: '',
          totalColaboradores: 0,
          periodicidadeExames: 'anual'
        });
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
      setFormData({
        identificador: '',
        dataElaboracao: '',
        dataValidade: '',
        responsavelTecnico: '',
        cargoResponsavel: '',
        crmResponsavel: '',
        observacoes: '',
        dataProximaRevisao: '',
        totalColaboradores: 0,
        periodicidadeExames: 'anual'
      });
      setDocumentFile(null);
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={handleClose} />
      <Card className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5" />
              Novo PCMSO
            </CardTitle>
            <CardDescription>
              Criar PCMSO vinculado ao PGR: {pgr?.identificador}
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={loading}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent>
          {/* Informações do PGR */}
          <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <span className="font-medium text-blue-900">PGR Vinculado</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Identificador:</span>
                <span className="ml-2 font-medium">{pgr?.identificador}</span>
              </div>
              <div>
                <span className="text-gray-600">Validade:</span>
                <span className="ml-2 font-medium">
                  {pgr?.dataValidade ? new Date(pgr.dataValidade).toLocaleDateString('pt-BR') : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Responsável:</span>
                <span className="ml-2 font-medium">{pgr?.responsavelTecnico}</span>
              </div>
              <div>
                <span className="text-gray-600">Total Expostos:</span>
                <span className="ml-2 font-medium">{pgr?.totalExpostos || 0}</span>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <span className="text-sm text-amber-800">
                O PCMSO herdará automaticamente a validade e dados do PGR
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Dados Básicos */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Dados Básicos</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="identificador">Identificador *</Label>
                  <Input
                    id="identificador"
                    value={formData.identificador}
                    onChange={(e) => handleInputChange('identificador', e.target.value)}
                    placeholder="Ex: PCMSO-2025-001"
                    required
                  />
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
            </div>

            {/* Responsável Técnico */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Responsável Técnico</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="responsavelTecnico">Nome do Responsável *</Label>
                  <Input
                    id="responsavelTecnico"
                    value={formData.responsavelTecnico}
                    onChange={(e) => handleInputChange('responsavelTecnico', e.target.value)}
                    placeholder="Nome completo"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="cargoResponsavel">Cargo *</Label>
                  <Input
                    id="cargoResponsavel"
                    value={formData.cargoResponsavel}
                    onChange={(e) => handleInputChange('cargoResponsavel', e.target.value)}
                    placeholder="Ex: Médico do Trabalho"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="crmResponsavel">CRM (opcional)</Label>
                  <Input
                    id="crmResponsavel"
                    value={formData.crmResponsavel}
                    onChange={(e) => handleInputChange('crmResponsavel', e.target.value)}
                    placeholder="Ex: CRM/SP 123456"
                  />
                </div>
                <div>
                  <Label htmlFor="totalColaboradores">Total de Colaboradores</Label>
                  <Input
                    id="totalColaboradores"
                    type="number"
                    min="0"
                    value={formData.totalColaboradores}
                    onChange={(e) => handleInputChange('totalColaboradores', parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
            </div>

            {/* Informações Complementares */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Informações Complementares</h3>
              
              <div>
                <Label htmlFor="dataProximaRevisao">Data da Próxima Revisão</Label>
                <Input
                  id="dataProximaRevisao"
                  type="date"
                  value={formData.dataProximaRevisao}
                  onChange={(e) => handleInputChange('dataProximaRevisao', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="observacoes">Observações</Label>
                <Textarea
                  id="observacoes"
                  value={formData.observacoes}
                  onChange={(e) => handleInputChange('observacoes', e.target.value)}
                  placeholder="Observações gerais sobre o PCMSO..."
                  rows={3}
                />
              </div>
            </div>

            {/* Upload de Documento */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Documento</h3>
              
              <div>
                <Label htmlFor="documento">Documento PDF (opcional)</Label>
                <div className="mt-2">
                  <Input
                    id="documento"
                    type="file"
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {documentFile && (
                    <div className="mt-2 flex items-center gap-2">
                      <Upload className="h-4 w-4 text-green-600" />
                      <span className="text-sm text-green-600">{documentFile.name}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Botões */}
            <div className="flex justify-end space-x-4 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-[#1D493C] hover:bg-[#1D493C]/90"
              >
                {loading ? "Criando..." : "Criar PCMSO"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default CreatePCMSOModal;
