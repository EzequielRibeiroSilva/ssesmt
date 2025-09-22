import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  User,
  Stethoscope,
  FileText,
  Download,
  Calendar,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Building,
  MapPin,
  Loader2,
  Edit
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import asoService from "../../services/aso.service";
import api from "../../services/api";

const ViewASOModal = ({ isOpen, onClose, aso: initialAso, onEdit }) => {
  const { toast } = useToast();
  const [aso, setAso] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [documentBlob, setDocumentBlob] = useState(null);
  const [documentLoading, setDocumentLoading] = useState(false);
  const [showDocumentViewer, setShowDocumentViewer] = useState(false);

  // Carregar dados completos do ASO
  useEffect(() => {
    if (isOpen && initialAso?.id) {
      setLoading(true);
      setError(null);
      setAso(null); // Limpar dados anteriores

      asoService.getASOById(initialAso.id)
        .then(response => {
          console.log('📋 [ASO INFO] Dados carregados:', response.data);
          console.log('👤 [ASO INFO] Employee data:', response.data.employee);
          console.log('🏢 [ASO INFO] Function data:', response.data.employee?.function);
          console.log('🏭 [ASO INFO] Sector data:', response.data.employee?.sector);
          setAso(response.data);
          setLoading(false);
        })
        .catch(error => {
          console.error('🚨 [ASO INFO] Erro ao carregar ASO:', error);
          setError('Erro ao carregar informações do ASO');
          setLoading(false);
        });
    } else if (!isOpen) {
      // Limpar estado quando modal fecha
      setAso(null);
      setError(null);
      setLoading(true);
      setShowDocumentViewer(false);
      if (documentBlob) {
        URL.revokeObjectURL(documentBlob);
        setDocumentBlob(null);
      }
    }
  }, [isOpen, initialAso?.id, documentBlob]);

  // Função para fechar visualizador de documento
  const handleCloseDocumentViewer = () => {
    setShowDocumentViewer(false);
    if (documentBlob) {
      URL.revokeObjectURL(documentBlob);
      setDocumentBlob(null);
    }
  };

  // Função para visualizar documento (igual ao PGR)
  const handleViewDocument = async () => {
    if (aso?.documentoPath) {
      setDocumentLoading(true);
      try {
        // Usar api do axios que tem interceptors de autenticação
        const response = await api.get(`/asos/${aso.id}/download`, {
          responseType: 'blob' // Importante para receber blob
        });

        const blob = response.data;
        console.log('✅ [ASO PDF] Blob recebido:', blob.size, 'bytes, tipo:', blob.type);

        // Verificar se é realmente um PDF
        if (blob.type && !blob.type.includes('application/pdf')) {
          throw new Error(`Servidor retornou ${blob.type} em vez de PDF.`);
        }

        const url = URL.createObjectURL(blob);
        setDocumentBlob(url);
        setShowDocumentViewer(true);
        setDocumentLoading(false);
      } catch (error) {
        console.error('🚨 [ASO PDF] Erro ao carregar PDF:', error);
        setDocumentLoading(false);
        toast({
          title: "Erro",
          description: "Erro ao carregar o documento",
          variant: "destructive",
        });
      }
    }
  };

  // Função para baixar documento
  const handleDownloadDocument = async () => {
    if (aso?.documentoPath) {
      try {
        const response = await api.get(`/asos/${aso.id}/download`, {
          responseType: 'blob'
        });

        const blob = response.data;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = aso.documentoNome || `ASO_${aso.identificador}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
      } catch (error) {
        console.error('Erro ao fazer download:', error);
        toast({
          title: "Erro",
          description: "Erro ao baixar o documento",
          variant: "destructive",
        });
      }
    }
  };



  // Função para formatar data
  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('pt-BR');
  };

  // Função para obter ícone do resultado
  const getResultIcon = (resultado) => {
    switch (resultado) {
      case 'apto':
        return <CheckCircle className="h-4 w-4 text-[#1D493C]" />;
      case 'inapto':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'apto_com_restricoes':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  // Função para obter label do resultado
  const getResultLabel = (resultado) => {
    switch (resultado) {
      case 'apto':
        return 'Apto';
      case 'inapto':
        return 'Inapto';
      case 'apto_com_restricoes':
        return 'Apto com Restrições';
      default:
        return resultado;
    }
  };

  // Função para obter label do tipo
  const getTipoLabel = (tipo) => {
    switch (tipo) {
      case 'admissional':
        return 'Admissional';
      case 'periodico':
        return 'Periódico';
      case 'retorno_trabalho':
        return 'Retorno ao Trabalho';
      case 'mudanca_funcao':
        return 'Mudança de Função';
      case 'demissional':
        return 'Demissional';
      default:
        return tipo;
    }
  };

  if (!isOpen || !initialAso) return null;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center space-x-2">
              <Stethoscope className="h-5 w-5 text-[#1D493C]" />
              <span>Detalhes do ASO</span>
              {aso && (
                <Badge variant="outline" className="font-mono">{aso.identificador}</Badge>
              )}
            </DialogTitle>

            <div className="flex items-center gap-2">
              {aso && onEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onClose(); // Fechar modal primeiro
                    onEdit(aso); // Depois abrir edição
                  }}
                  className="flex items-center space-x-2"
                >
                  <Edit className="h-4 w-4" />
                  <span>Editar</span>
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 pr-2">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Carregando informações do ASO...</span>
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

          {!loading && !error && aso && (
            <>
              {/* Informações do Colaborador */}
              <div className="bg-muted/20 rounded-lg p-4 border">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <User className="h-5 w-5 mr-2 text-muted-foreground" />
                  Colaborador
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Nome:</span>
                      <p className="text-base font-medium">{aso.employee?.name}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Matrícula:</span>
                      <p className="text-base">{aso.employee?.matricula}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Função:</span>
                      <p className="text-base">{aso.employee?.function?.name || aso.employee?.funcao || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Setor:</span>
                      <p className="text-base">{aso.employee?.sector?.name || aso.employee?.setor || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-muted-foreground/20">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center space-x-2">
                      <Building className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Empresa:</span>
                      <span className="font-medium">{aso.company?.name}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Unidade:</span>
                      <span className="font-medium">{aso.unit?.name}</span>
                    </div>
                  </div>
                </div>
              </div>

          {/* Visão Geral do ASO */}
          <div className="bg-muted/20 rounded-lg p-4 border">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <FileText className="h-5 w-5 mr-2 text-muted-foreground" />
              Visão geral do ASO
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Identificador:</span>
                  <p className="text-base font-semibold">{aso.identificador}</p>
                </div>

                <div>
                  <span className="text-sm font-medium text-muted-foreground">Tipo de ASO:</span>
                  <p className="text-base">{getTipoLabel(aso.tipoASO)}</p>
                </div>

                <div>
                  <span className="text-sm font-medium text-muted-foreground">Resultado:</span>
                  <div className="flex items-center space-x-2 mt-1">
                    {getResultIcon(aso.resultadoGeral)}
                    <span className="text-base font-medium">{getResultLabel(aso.resultadoGeral)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Data de Realização:</span>
                  <p className="text-base flex items-center">
                    <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                    {formatDate(aso.dataRealizacao)}
                  </p>
                </div>

                <div>
                  <span className="text-sm font-medium text-muted-foreground">Data de Validade:</span>
                  <p className="text-base flex items-center">
                    <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                    {formatDate(aso.dataValidade) || 'N/A'}
                  </p>
                </div>

                <div>
                  <span className="text-sm font-medium text-muted-foreground">Empresa:</span>
                  <p className="text-base">{aso.company?.name}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Médico Responsável */}
          <div className="bg-muted/10 rounded-lg p-4 border">
            <h3 className="text-lg font-semibold mb-3 flex items-center">
              <Stethoscope className="h-5 w-5 mr-2 text-muted-foreground" />
              Médico Responsável
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-muted-foreground">Nome:</span>
                <p className="text-base font-medium">{aso.medicoResponsavel}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">CRM:</span>
                <p className="text-base">{aso.crmMedico}</p>
              </div>
              {aso.clinicaLocal && (
                <div className="md:col-span-2">
                  <span className="text-sm font-medium text-muted-foreground">Clínica/Local:</span>
                  <p className="text-base">{aso.clinicaLocal}</p>
                </div>
              )}
            </div>
          </div>

          {/* Observações e Restrições */}
          {(aso.restricoesMedicas || aso.observacoesMedicas) && (
            <div className="bg-muted/10 rounded-lg p-4 border">
              <h3 className="text-lg font-semibold mb-3 flex items-center">
                <AlertTriangle className="h-5 w-5 mr-2 text-muted-foreground" />
                Observações Médicas
              </h3>

              <div className="space-y-4">
                {aso.restricoesMedicas && (
                  <div>
                    <span className="text-sm font-medium text-muted-foreground flex items-center space-x-1">
                      <AlertCircle className="h-3 w-3 text-yellow-600" />
                      <span>Restrições Médicas:</span>
                    </span>
                    <p className="text-sm bg-yellow-50 p-3 rounded border border-yellow-200 mt-1">
                      {aso.restricoesMedicas}
                    </p>
                  </div>
                )}

                {aso.observacoesMedicas && (
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">Observações:</span>
                    <p className="text-sm mt-1 p-2 bg-muted/30 rounded">{aso.observacoesMedicas}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Exames Realizados */}
          {aso.exams && aso.exams.length > 0 && (
            <div className="bg-muted/10 rounded-lg p-4 border">
              <h3 className="text-lg font-semibold mb-3 flex items-center">
                <Stethoscope className="h-5 w-5 mr-2 text-muted-foreground" />
                Exames Realizados: {aso.exams.length}
              </h3>
                <div className="space-y-4">
                  {aso.exams.map((exam, index) => (
                    <div key={exam.id || index} className="border rounded-lg p-4 bg-gray-50">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">
                            {exam.examType?.nome || 'Exame não identificado'}
                          </h4>
                          {exam.examType?.categoria && (
                            <Badge variant="secondary" className="mt-1 text-xs">
                              {exam.examType.categoria}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          {exam.obrigatorio && (
                            <Badge variant="outline" className="text-xs">
                              Obrigatório
                            </Badge>
                          )}
                          <Badge
                            className={
                              exam.resultado === 'normal' ? 'bg-green-100 text-green-800 hover:bg-green-100' :
                              exam.resultado === 'alterado' ? 'bg-red-100 text-red-800 hover:bg-red-100' :
                              'bg-gray-100 text-gray-800 hover:bg-gray-100'
                            }
                          >
                            {exam.resultado === 'normal' ? 'Normal' :
                             exam.resultado === 'alterado' ? 'Alterado' :
                             'Não Realizado'}
                          </Badge>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        {exam.dataRealizacao && (
                          <div>
                            <span className="font-medium text-gray-600">Data:</span>
                            <span className="ml-2">{formatDate(exam.dataRealizacao)}</span>
                          </div>
                        )}
                        {exam.laboratorio && (
                          <div>
                            <span className="font-medium text-gray-600">Laboratório:</span>
                            <span className="ml-2">{exam.laboratorio}</span>
                          </div>
                        )}
                        {exam.valorReferencia && (
                          <div>
                            <span className="font-medium text-gray-600">Valor de Referência:</span>
                            <span className="ml-2">{exam.valorReferencia}</span>
                          </div>
                        )}
                        {exam.metodologia && (
                          <div>
                            <span className="font-medium text-gray-600">Metodologia:</span>
                            <span className="ml-2">{exam.metodologia}</span>
                          </div>
                        )}
                      </div>

                      {exam.observacoes && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <span className="font-medium text-gray-600 text-sm">Observações:</span>
                          <p className="text-sm text-gray-700 mt-1">{exam.observacoes}</p>
                        </div>
                      )}

                      {exam.interpretacao && (
                        <div className="mt-2">
                          <span className="font-medium text-gray-600 text-sm">Interpretação:</span>
                          <p className="text-sm text-gray-700 mt-1">{exam.interpretacao}</p>
                        </div>
                      )}

                      {exam.recomendacoes && (
                        <div className="mt-2">
                          <span className="font-medium text-gray-600 text-sm">Recomendações:</span>
                          <p className="text-sm text-gray-700 mt-1">{exam.recomendacoes}</p>
                        </div>
                      )}

                      {exam.motivoNaoRealizacao && (
                        <div className="mt-2">
                          <span className="font-medium text-red-600 text-sm">Motivo não realização:</span>
                          <p className="text-sm text-red-700 mt-1">{exam.motivoNaoRealizacao}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* Visualizador de Documento */}
        {showDocumentViewer && documentBlob && aso && (
          <div className="mt-4 space-y-4">
            <div className="bg-muted/30 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Documento ASO - {aso.identificador}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Arquivo: {aso.documentoNome}
              </p>

              {/* PDF via iframe com blob autenticado */}
              <div className="flex justify-center bg-muted/20 p-4 rounded-lg">
                <iframe
                  src={documentBlob}
                  width="100%"
                  height="500px"
                  style={{ border: 'none' }}
                  title="Documento ASO PDF"
                />
              </div>

              <div className="flex justify-end mt-4">
                <Button variant="outline" onClick={handleCloseDocumentViewer}>
                  Fechar Visualização
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Botões de Ação */}
        <div className="flex-shrink-0 flex justify-between items-center pt-4 border-t mt-4">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>

          {aso?.documentoPath && (
            <div className="flex space-x-2">
              <Button variant="outline" onClick={handleDownloadDocument}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button
                onClick={handleViewDocument}
                disabled={documentLoading}
              >
                {documentLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Eye className="h-4 w-4 mr-2" />
                )}
                Visualizar ASO
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
};

export default ViewASOModal;
