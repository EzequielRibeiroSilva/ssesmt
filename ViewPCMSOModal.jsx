import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Stethoscope,
  Edit,
  Download,
  FileText,
  Calendar,
  User,
  Building,
  AlertCircle,
  Save,
  Upload,
  Loader2,
  CheckCircle,
  Clock,
  Users,
  TestTube,
  Shield
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import pcmsoService from "@/services/pcmso.service";

const ViewPCMSOModal = ({ open, onClose, onSuccess, pcmsoId }) => {
  const [loading, setLoading] = useState(false);
  const [pcmso, setPcmso] = useState(null);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [documentFile, setDocumentFile] = useState(null);
  const { toast } = useToast();

  // Estado do formulário de edição
  const [editData, setEditData] = useState({
    identificador: '',
    dataElaboracao: '',
    responsavelTecnico: '',
    cargoResponsavel: 'Médico do Trabalho',
    crmResponsavel: '',
    observacoes: '',
    totalColaboradores: 0,
    periodicidadeExames: 'anual'
  });

  // Funções auxiliares
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';

    // CORREÇÃO CRÍTICA: Sempre priorizar formato ISO string para evitar problemas de timezone
    if (typeof dateString === 'string') {
      // Formato ISO (YYYY-MM-DD) - conversão direta sem timezone
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
      }

      // Formato ISO com horário (YYYY-MM-DDTHH:mm:ss) - extrair apenas a data
      if (/^\d{4}-\d{2}-\d{2}T/.test(dateString)) {
        const [datePart] = dateString.split('T');
        const [year, month, day] = datePart.split('-');
        return `${day}/${month}/${year}`;
      }
    }

    // Fallback para Date objects (usar com cuidado devido a timezone)
    const dateObj = new Date(dateString);
    if (isNaN(dateObj.getTime())) return 'N/A';

    // CORREÇÃO: Usar UTC para evitar conversões de timezone
    const year = dateObj.getUTCFullYear();
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getUTCDate()).padStart(2, '0');

    return `${day}/${month}/${year}`;
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      ativo: {
        variant: "default",
        style: { backgroundColor: '#1D493C' },
        icon: CheckCircle,
        text: "Ativo"
      },
      vencendo: {
        variant: "secondary",
        style: { backgroundColor: '#f59e0b' },
        icon: Clock,
        text: "Vencendo"
      },
      vencido: {
        variant: "destructive",
        style: {},
        icon: AlertCircle,
        text: "Vencido"
      }
    };

    const config = statusConfig[status] || statusConfig.ativo;
    const IconComponent = config.icon;

    return (
      <Badge variant={config.variant} style={config.style} className="flex items-center space-x-1">
        <IconComponent className="h-3 w-3" />
        <span>{config.text}</span>
      </Badge>
    );
  };

  const getPeriodicidadeLabel = (periodicidade) => {
    const labels = {
      anual: 'Anual',
      semestral: 'Semestral',
      bienal: 'Bienal',
      conforme_risco: 'Conforme Risco'
    };
    return labels[periodicidade] || periodicidade;
  };

  // Carregar dados do PCMSO quando modal abrir
  useEffect(() => {
    if (open && pcmsoId) {
      loadPCMSO();
    }
  }, [open, pcmsoId]);

  const loadPCMSO = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔍 [VIEW PCMSO] Carregando PCMSO ID:', pcmsoId);

      const response = await pcmsoService.getPCMSOById(pcmsoId);

      if (response.success) {
        setPcmso(response.data);

        // Inicializar dados de edição
        setEditData({
          identificador: response.data.identificador || '',
          dataElaboracao: response.data.dataElaboracao ? new Date(response.data.dataElaboracao).toISOString().split('T')[0] : '',
          responsavelTecnico: response.data.responsavelTecnico || '',
          cargoResponsavel: response.data.cargoResponsavel || 'Médico do Trabalho',
          crmResponsavel: response.data.crmResponsavel || '',
          observacoes: response.data.observacoes || '',
          totalColaboradores: response.data.totalColaboradores || 0,
          periodicidadeExames: response.data.periodicidadeExames || 'anual'
        });

        console.log('✅ [VIEW PCMSO] PCMSO carregado:', response.data.identificador);
      } else {
        setError(response.message || 'Erro ao carregar PCMSO');
      }
    } catch (error) {
      console.error('Erro ao carregar PCMSO:', error);
      setError(error.response?.data?.message || 'Não foi possível carregar os dados do PCMSO');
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
        responsavelTecnico: pcmso.responsavelTecnico || '',
        cargoResponsavel: pcmso.cargoResponsavel || 'Médico do Trabalho',
        crmResponsavel: pcmso.crmResponsavel || '',
        observacoes: pcmso.observacoes || '',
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

    // CORREÇÃO CRÍTICA: Sempre priorizar formato ISO string para evitar problemas de timezone
    if (typeof dateString === 'string') {
      // Formato ISO (YYYY-MM-DD) - conversão direta sem timezone
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
      }

      // Formato ISO com horário (YYYY-MM-DDTHH:mm:ss) - extrair apenas a data
      if (/^\d{4}-\d{2}-\d{2}T/.test(dateString)) {
        const [datePart] = dateString.split('T');
        const [year, month, day] = datePart.split('-');
        return `${day}/${month}/${year}`;
      }
    }

    // Fallback para Date objects (usar com cuidado devido a timezone)
    const dateObj = new Date(dateString);
    if (isNaN(dateObj.getTime())) return 'N/A';

    // CORREÇÃO: Usar UTC para evitar conversões de timezone
    const year = dateObj.getUTCFullYear();
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getUTCDate()).padStart(2, '0');

    return `${day}/${month}/${year}`;
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col" aria-describedby="pcmso-info-description">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center space-x-2">
            <Stethoscope className="h-5 w-5 text-muted-foreground" />
            <span>Informações do PCMSO</span>
            {pcmso && (
              <Badge variant="outline" className="ml-2">
                {pcmso.identificador}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div id="pcmso-info-description" className="sr-only">
          Modal com informações detalhadas do Programa de Controle Médico de Saúde Ocupacional (PCMSO)
        </div>

        <div className="flex-1 overflow-y-auto space-y-6 pr-2">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Carregando informações do PCMSO...</span>
            </div>
          )}

          {error && (
            <Alert className="border-destructive/20 bg-destructive/10">
              <AlertCircle className="h-4 w-4 text-destructive" />
              <AlertDescription className="text-destructive">
                {error}
              </AlertDescription>
            </Alert>
          )}

          {!loading && !error && pcmso && (
            <>
              {/* PGR Vinculado */}
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-blue-600" />
                  PGR Vinculado
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">Identificador:</span>
                    <p className="text-base font-semibold">{pcmso.pgr?.identificador || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">Validade do PGR:</span>
                    <p className="text-base flex items-center">
                      <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                      {formatDate(pcmso.pgr?.dataValidade)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Visão Geral do PCMSO */}
              <div className="bg-muted/20 rounded-lg p-4 border">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <Building className="h-5 w-5 mr-2 text-muted-foreground" />
                  Visão geral do PCMSO
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Identificador:</span>
                      <p className="text-base font-semibold">{pcmso.identificador}</p>
                    </div>

                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Status:</span>
                      <div className="mt-1">
                        {getStatusBadge(pcmso.status)}
                      </div>
                    </div>

                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Periodicidade dos Exames:</span>
                      <p className="text-base">{getPeriodicidadeLabel(pcmso.periodicidadeExames)}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Data de Elaboração:</span>
                      <p className="text-base flex items-center">
                        <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                        {formatDate(pcmso.dataElaboracao)}
                      </p>
                    </div>

                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Data de Validade:</span>
                      <p className="text-base flex items-center">
                        <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                        {formatDate(pcmso.dataValidade)}
                      </p>
                    </div>

                    {pcmso.dataProximaRevisao && (
                      <div>
                        <span className="text-sm font-medium text-muted-foreground">Próxima Revisão:</span>
                        <p className="text-base flex items-center">
                          <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                          {formatDate(pcmso.dataProximaRevisao)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Responsável Técnico */}
              <div className="bg-muted/10 rounded-lg p-4 border">
                <h3 className="text-lg font-semibold mb-3 flex items-center">
                  <User className="h-5 w-5 mr-2 text-muted-foreground" />
                  Responsável Técnico
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">Nome:</span>
                    <p className="text-base font-medium">{pcmso.responsavelTecnico}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">Cargo:</span>
                    <p className="text-base">{pcmso.cargoResponsavel}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">CRM:</span>
                    <p className="text-base font-mono">{pcmso.crmResponsavel || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Colaboradores Cobertos */}
              <div className="bg-muted/10 rounded-lg p-4 border">
                <h3 className="text-lg font-semibold mb-3 flex items-center">
                  <Users className="h-5 w-5 mr-2 text-muted-foreground" />
                  Colaboradores Cobertos
                </h3>

                <div className="flex items-center space-x-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-foreground">{pcmso.totalColaboradores}</div>
                    <div className="text-sm text-muted-foreground">Total de Colaboradores</div>
                  </div>
                </div>
              </div>

              {/* Exames por Setor */}
              {pcmso.sectorExams && pcmso.sectorExams.length > 0 && (
                <div className="bg-muted/10 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <TestTube className="h-5 w-5 mr-2 text-muted-foreground" />
                    Exames por Setor ({pcmso.sectorExams.length})
                  </h3>

                  <div className="space-y-4">
                    {pcmso.sectorExams.map((sectorExam, index) => (
                      <div key={index} className="bg-background rounded p-3 border">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-medium text-base">{sectorExam.examType?.nome}</p>
                            <p className="text-sm text-muted-foreground">
                              Setor: {sectorExam.sector?.name}
                            </p>
                            {sectorExam.examType?.categoria && (
                              <Badge variant="outline" className="mt-1">
                                {sectorExam.examType.categoria}
                              </Badge>
                            )}
                          </div>
                          <div className="text-right">
                            <Badge variant={sectorExam.obrigatorio ? "default" : "secondary"}>
                              {sectorExam.obrigatorio ? "Obrigatório" : "Opcional"}
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {getPeriodicidadeLabel(sectorExam.periodicidade)}
                            </p>
                          </div>
                        </div>

                        {sectorExam.tiposASOAplicaveis && sectorExam.tiposASOAplicaveis.length > 0 && (
                          <div className="mt-2">
                            <span className="text-xs text-muted-foreground">Tipos de ASO: </span>
                            <span className="text-xs">
                              {sectorExam.tiposASOAplicaveis.join(', ')}
                            </span>
                          </div>
                        )}

                        {sectorExam.observacoes && (
                          <div className="mt-2">
                            <span className="text-xs text-muted-foreground">Observações: </span>
                            <span className="text-xs">{sectorExam.observacoes}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Exames por Função */}
              {pcmso.functionExams && pcmso.functionExams.length > 0 && (
                <div className="bg-muted/10 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <Shield className="h-5 w-5 mr-2 text-muted-foreground" />
                    Exames por Função ({pcmso.functionExams.length})
                  </h3>

                  <div className="space-y-4">
                    {pcmso.functionExams.map((functionExam, index) => (
                      <div key={index} className="bg-background rounded p-3 border">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-medium text-base">{functionExam.examType?.nome}</p>
                            <p className="text-sm text-muted-foreground">
                              Função: {functionExam.function?.name}
                            </p>
                            {functionExam.examType?.categoria && (
                              <Badge variant="outline" className="mt-1">
                                {functionExam.examType.categoria}
                              </Badge>
                            )}
                          </div>
                          <div className="text-right">
                            <Badge variant={functionExam.obrigatorio ? "default" : "secondary"}>
                              {functionExam.obrigatorio ? "Obrigatório" : "Opcional"}
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {getPeriodicidadeLabel(functionExam.periodicidade)}
                            </p>
                          </div>
                        </div>

                        {functionExam.tiposASOAplicaveis && functionExam.tiposASOAplicaveis.length > 0 && (
                          <div className="mt-2">
                            <span className="text-xs text-muted-foreground">Tipos de ASO: </span>
                            <span className="text-xs">
                              {functionExam.tiposASOAplicaveis.join(', ')}
                            </span>
                          </div>
                        )}

                        {functionExam.observacoes && (
                          <div className="mt-2">
                            <span className="text-xs text-muted-foreground">Observações: </span>
                            <span className="text-xs">{functionExam.observacoes}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Observações */}
              {pcmso.observacoes && (
                <div className="bg-muted/10 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2 text-muted-foreground" />
                    Observações
                  </h3>
                  <p className="text-base whitespace-pre-wrap">{pcmso.observacoes}</p>
                </div>
              )}

              {/* Documento */}
              {pcmso.documentoPath && (
                <div className="bg-muted/10 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-muted-foreground" />
                    Documento
                  </h3>

                  <div className="flex items-center justify-between p-3 bg-background rounded border">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-8 w-8 text-red-500" />
                      <div>
                        <p className="font-medium">{pcmso.documentoNome || 'Documento PCMSO'}</p>
                        <p className="text-sm text-muted-foreground">PDF</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDownload}
                      className="flex items-center space-x-2"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Informações de Auditoria */}
              <div className="bg-muted/5 rounded-lg p-4 border border-dashed">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
                  <div>
                    <span className="font-medium">Criado em:</span>
                    <p>{formatDate(pcmso.createdAt)}</p>
                  </div>
                  <div>
                    <span className="font-medium">Última atualização:</span>
                    <p>{formatDate(pcmso.updatedAt)}</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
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
