import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  X, 
  Stethoscope, 
  Edit, 
  Download, 
  FileText, 
  Calendar, 
  User, 
  Building, 
  AlertCircle,
  Save,
  Upload
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import pcmsoService from "@/services/pcmso.service";

const ViewPCMSOModal = ({ open, onClose, onSuccess, pcmsoId }) => {
  const [loading, setLoading] = useState(false);
  const [pcmso, setPcmso] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [documentFile, setDocumentFile] = useState(null);
  const { toast } = useToast();

  // Estado do formulário de edição
  const [editData, setEditData] = useState({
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

  // Carregar dados do PCMSO quando modal abrir
  useEffect(() => {
    if (open && pcmsoId) {
      loadPCMSO();
    }
  }, [open, pcmsoId]);

  const loadPCMSO = async () => {
    try {
      setLoading(true);
      console.log('🔍 [VIEW PCMSO] Carregando PCMSO ID:', pcmsoId);

      const response = await pcmsoService.getPCMSOById(pcmsoId);
      
      if (response.success) {
        setPcmso(response.data);
        
        // Inicializar dados de edição
        setEditData({
          identificador: response.data.identificador || '',
          dataElaboracao: response.data.dataElaboracao ? new Date(response.data.dataElaboracao).toISOString().split('T')[0] : '',
          dataValidade: response.data.dataValidade ? new Date(response.data.dataValidade).toISOString().split('T')[0] : '',
          responsavelTecnico: response.data.responsavelTecnico || '',
          cargoResponsavel: response.data.cargoResponsavel || '',
          crmResponsavel: response.data.crmResponsavel || '',
          observacoes: response.data.observacoes || '',
          dataProximaRevisao: response.data.dataProximaRevisao ? new Date(response.data.dataProximaRevisao).toISOString().split('T')[0] : '',
          totalColaboradores: response.data.totalColaboradores || 0,
          periodicidadeExames: response.data.periodicidadeExames || 'anual'
        });

        console.log('✅ [VIEW PCMSO] PCMSO carregado:', response.data.identificador);
      }
    } catch (error) {
      console.error('Erro ao carregar PCMSO:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados do PCMSO",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setEditData(prev => ({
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

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setDocumentFile(null);
    // Restaurar dados originais
    if (pcmso) {
      setEditData({
        identificador: pcmso.identificador || '',
        dataElaboracao: pcmso.dataElaboracao ? new Date(pcmso.dataElaboracao).toISOString().split('T')[0] : '',
        dataValidade: pcmso.dataValidade ? new Date(pcmso.dataValidade).toISOString().split('T')[0] : '',
        responsavelTecnico: pcmso.responsavelTecnico || '',
        cargoResponsavel: pcmso.cargoResponsavel || '',
        crmResponsavel: pcmso.crmResponsavel || '',
        observacoes: pcmso.observacoes || '',
        dataProximaRevisao: pcmso.dataProximaRevisao ? new Date(pcmso.dataProximaRevisao).toISOString().split('T')[0] : '',
        totalColaboradores: pcmso.totalColaboradores || 0,
        periodicidadeExames: pcmso.periodicidadeExames || 'anual'
      });
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      // Validar dados
      const validation = pcmsoService.validatePCMSOData({
        ...editData,
        pgrId: pcmso.pgrId
      });

      if (!validation.isValid) {
        toast({
          title: "Erro de Validação",
          description: validation.errors.join(', '),
          variant: "destructive",
        });
        return;
      }

      console.log('🔍 [EDIT PCMSO] Atualizando PCMSO:', pcmso.id);

      const response = await pcmsoService.updatePCMSO(pcmso.id, editData, documentFile);

      if (response.success) {
        toast({
          title: "Sucesso",
          description: "PCMSO atualizado com sucesso",
        });

        // Atualizar dados locais
        setPcmso(response.data);
        setIsEditing(false);
        setDocumentFile(null);

        // Chamar callback de sucesso
        if (onSuccess) {
          onSuccess(response.data);
        }
      }
    } catch (error) {
      console.error('Erro ao atualizar PCMSO:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao atualizar PCMSO",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      if (!pcmso.documentoPath) {
        toast({
          title: "Aviso",
          description: "Nenhum documento disponível para download",
          variant: "destructive",
        });
        return;
      }

      console.log('📥 [DOWNLOAD PCMSO] Iniciando download:', pcmso.id);

      const response = await pcmsoService.downloadPCMSO(pcmso.id);
      
      // Criar URL para download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', pcmso.documentoNome || `PCMSO-${pcmso.identificador}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Sucesso",
        description: "Download iniciado",
      });
    } catch (error) {
      console.error('Erro ao fazer download:', error);
      toast({
        title: "Erro",
        description: "Erro ao fazer download do documento",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    if (!loading) {
      setPcmso(null);
      setIsEditing(false);
      setDocumentFile(null);
      onClose();
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      ativo: { color: "bg-green-100 text-green-800", label: "Ativo" },
      vencendo: { color: "bg-yellow-100 text-yellow-800", label: "Vencendo" },
      vencido: { color: "bg-red-100 text-red-800", label: "Vencido" }
    };

    const config = statusConfig[status] || statusConfig.ativo;
    return (
      <Badge className={config.color}>
        {config.label}
      </Badge>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('pt-BR');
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
              {pcmso ? `PCMSO: ${pcmso.identificador}` : 'Carregando...'}
            </CardTitle>
            <CardDescription>
              {pcmso ? `Vinculado ao PGR: ${pcmso.pgr?.identificador}` : 'Detalhes do PCMSO'}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {pcmso && (
              <>
                {!isEditing && (
                  <>
                    <Button variant="outline" size="sm" onClick={handleEdit}>
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                    {pcmso.documentoPath && (
                      <Button variant="outline" size="sm" onClick={handleDownload}>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    )}
                  </>
                )}
                {isEditing && (
                  <>
                    <Button variant="outline" size="sm" onClick={handleCancelEdit} disabled={loading}>
                      Cancelar
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={loading} className="bg-[#1D493C] hover:bg-[#1D493C]/90">
                      <Save className="h-4 w-4 mr-2" />
                      {loading ? "Salvando..." : "Salvar"}
                    </Button>
                  </>
                )}
              </>
            )}
            <Button variant="ghost" size="sm" onClick={handleClose} disabled={loading}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {loading && !pcmso ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1D493C] mx-auto mb-4"></div>
                <p className="text-gray-600">Carregando dados do PCMSO...</p>
              </div>
            </div>
          ) : pcmso ? (
            <div className="space-y-6">
              {/* Informações do PGR Vinculado */}
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="h-4 w-4 text-blue-600" />
                  <span className="font-medium text-blue-900">PGR Vinculado</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Identificador:</span>
                    <span className="ml-2 font-medium">{pcmso.pgr?.identificador}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Validade:</span>
                    <span className="ml-2 font-medium">{formatDate(pcmso.pgr?.dataValidade)}</span>
                  </div>
                </div>
              </div>

              {/* Status e Dados Básicos */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Informações Básicas</h3>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Status:</span>
                      {getStatusBadge(pcmso.status)}
                    </div>
                    
                    <div>
                      <span className="text-gray-600">Identificador:</span>
                      {isEditing ? (
                        <Input
                          value={editData.identificador}
                          onChange={(e) => handleInputChange('identificador', e.target.value)}
                          className="mt-1"
                        />
                      ) : (
                        <span className="ml-2 font-medium">{pcmso.identificador}</span>
                      )}
                    </div>

                    <div>
                      <span className="text-gray-600">Periodicidade dos Exames:</span>
                      {isEditing ? (
                        <Select
                          value={editData.periodicidadeExames}
                          onValueChange={(value) => handleInputChange('periodicidadeExames', value)}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="anual">Anual</SelectItem>
                            <SelectItem value="semestral">Semestral</SelectItem>
                            <SelectItem value="bienal">Bienal</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="ml-2 font-medium capitalize">{pcmso.periodicidadeExames}</span>
                      )}
                    </div>

                    <div>
                      <span className="text-gray-600">Total de Colaboradores:</span>
                      {isEditing ? (
                        <Input
                          type="number"
                          min="0"
                          value={editData.totalColaboradores}
                          onChange={(e) => handleInputChange('totalColaboradores', parseInt(e.target.value) || 0)}
                          className="mt-1"
                        />
                      ) : (
                        <span className="ml-2 font-medium">{pcmso.totalColaboradores}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Datas</h3>
                  
                  <div className="space-y-3">
                    <div>
                      <span className="text-gray-600">Data de Elaboração:</span>
                      {isEditing ? (
                        <Input
                          type="date"
                          value={editData.dataElaboracao}
                          onChange={(e) => handleInputChange('dataElaboracao', e.target.value)}
                          className="mt-1"
                        />
                      ) : (
                        <span className="ml-2 font-medium">{formatDate(pcmso.dataElaboracao)}</span>
                      )}
                    </div>

                    <div>
                      <span className="text-gray-600">Data de Validade:</span>
                      {isEditing ? (
                        <Input
                          type="date"
                          value={editData.dataValidade}
                          onChange={(e) => handleInputChange('dataValidade', e.target.value)}
                          className="mt-1"
                        />
                      ) : (
                        <span className="ml-2 font-medium">{formatDate(pcmso.dataValidade)}</span>
                      )}
                    </div>

                    <div>
                      <span className="text-gray-600">Próxima Revisão:</span>
                      {isEditing ? (
                        <Input
                          type="date"
                          value={editData.dataProximaRevisao}
                          onChange={(e) => handleInputChange('dataProximaRevisao', e.target.value)}
                          className="mt-1"
                        />
                      ) : (
                        <span className="ml-2 font-medium">{formatDate(pcmso.dataProximaRevisao)}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Responsável Técnico */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Responsável Técnico</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Nome do Responsável</Label>
                    {isEditing ? (
                      <Input
                        value={editData.responsavelTecnico}
                        onChange={(e) => handleInputChange('responsavelTecnico', e.target.value)}
                        className="mt-1"
                      />
                    ) : (
                      <p className="mt-1 font-medium">{pcmso.responsavelTecnico}</p>
                    )}
                  </div>

                  <div>
                    <Label>Cargo</Label>
                    {isEditing ? (
                      <Input
                        value={editData.cargoResponsavel}
                        onChange={(e) => handleInputChange('cargoResponsavel', e.target.value)}
                        className="mt-1"
                      />
                    ) : (
                      <p className="mt-1 font-medium">{pcmso.cargoResponsavel}</p>
                    )}
                  </div>

                  <div>
                    <Label>CRM</Label>
                    {isEditing ? (
                      <Input
                        value={editData.crmResponsavel}
                        onChange={(e) => handleInputChange('crmResponsavel', e.target.value)}
                        className="mt-1"
                        placeholder="Ex: CRM/SP 123456"
                      />
                    ) : (
                      <p className="mt-1 font-medium">{pcmso.crmResponsavel || 'N/A'}</p>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Observações */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Observações</h3>
                {isEditing ? (
                  <Textarea
                    value={editData.observacoes}
                    onChange={(e) => handleInputChange('observacoes', e.target.value)}
                    placeholder="Observações gerais sobre o PCMSO..."
                    rows={4}
                  />
                ) : (
                  <p className="text-gray-700 whitespace-pre-wrap">
                    {pcmso.observacoes || 'Nenhuma observação registrada.'}
                  </p>
                )}
              </div>

              {/* Documento */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Documento</h3>
                
                {isEditing ? (
                  <div>
                    <Label>Atualizar Documento PDF</Label>
                    <Input
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="mt-1 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {documentFile && (
                      <div className="mt-2 flex items-center gap-2">
                        <Upload className="h-4 w-4 text-green-600" />
                        <span className="text-sm text-green-600">{documentFile.name}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-4">
                    {pcmso.documentoPath ? (
                      <>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-blue-600" />
                          <span className="text-sm">{pcmso.documentoNome || 'Documento PCMSO'}</span>
                        </div>
                        <Button variant="outline" size="sm" onClick={handleDownload}>
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </Button>
                      </>
                    ) : (
                      <p className="text-gray-500 text-sm">Nenhum documento anexado</p>
                    )}
                  </div>
                )}
              </div>

              {/* Informações do Sistema */}
              <Separator />
              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                <div>
                  <span>Criado em:</span>
                  <span className="ml-2">{formatDate(pcmso.createdAt)}</span>
                </div>
                <div>
                  <span>Última atualização:</span>
                  <span className="ml-2">{formatDate(pcmso.updatedAt)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Erro ao carregar dados do PCMSO</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ViewPCMSOModal;
