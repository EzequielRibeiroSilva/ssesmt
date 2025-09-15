import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  User,
  Stethoscope,
  FileText,
  Download,
  Calendar,
  AlertCircle,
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
  const [downloading, setDownloading] = useState(false);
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
        return <CheckCircle className="h-4 w-4 text-green-600" />;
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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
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

        <div className="space-y-6">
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
              <Card className="border-l-4 border-l-[#1D493C]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center space-x-2">
                <User className="h-4 w-4" />
                <span>Colaborador</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="font-medium">{aso.employee?.name}</p>
                  <p className="text-sm text-gray-500">Mat: {aso.employee?.matricula}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {aso.employee?.function?.name && (
                    <Badge variant="outline">{aso.employee.function.name}</Badge>
                  )}
                  {aso.employee?.sector?.name && (
                    <Badge variant="secondary">{aso.employee.sector.name}</Badge>
                  )}
                </div>
              </div>
              
              <div className="mt-3 flex items-center space-x-4 text-sm text-gray-600">
                <div className="flex items-center space-x-1">
                  <Building className="h-3 w-3" />
                  <span>{aso.company?.name}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <MapPin className="h-3 w-3" />
                  <span>{aso.unit?.name}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Informações do ASO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Dados Básicos */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center space-x-2">
                  <FileText className="h-4 w-4" />
                  <span>Dados do Exame</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-600">Tipo de ASO</p>
                  <p className="font-medium">{getTipoLabel(aso.tipoASO)}</p>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-600">Resultado</p>
                  <div className="flex items-center space-x-2">
                    {getResultIcon(aso.resultadoGeral)}
                    <span className="font-medium">{getResultLabel(aso.resultadoGeral)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Data Realização</p>
                    <p className="font-medium">{formatDate(aso.dataRealizacao)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Data Validade</p>
                    <p className="font-medium">{formatDate(aso.dataValidade) || 'N/A'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Dados do Médico */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center space-x-2">
                  <Stethoscope className="h-4 w-4" />
                  <span>Médico Responsável</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-600">Nome</p>
                  <p className="font-medium">{aso.medicoResponsavel}</p>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-600">CRM</p>
                  <p className="font-medium">{aso.crmMedico}</p>
                </div>

                {aso.clinicaLocal && (
                  <div>
                    <p className="text-sm font-medium text-gray-600">Clínica/Local</p>
                    <p className="font-medium">{aso.clinicaLocal}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Observações e Restrições */}
          {(aso.restricoesMedicas || aso.observacoesMedicas) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Observações Médicas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {aso.restricoesMedicas && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 flex items-center space-x-1">
                      <AlertCircle className="h-3 w-3 text-yellow-600" />
                      <span>Restrições Médicas</span>
                    </p>
                    <p className="text-sm bg-yellow-50 p-2 rounded border border-yellow-200">
                      {aso.restricoesMedicas}
                    </p>
                  </div>
                )}
                
                {aso.observacoesMedicas && (
                  <div>
                    <p className="text-sm font-medium text-gray-600">Observações</p>
                    <p className="text-sm">{aso.observacoesMedicas}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Exames Realizados */}
          {aso.exams && aso.exams.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center space-x-2">
                  <Stethoscope className="h-4 w-4" />
                  <span>Exames Realizados</span>
                  <Badge variant="outline" className="ml-2">
                    {aso.exams.length} exame{aso.exams.length !== 1 ? 's' : ''}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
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
              </CardContent>
            </Card>
          )}
            </>
          )}
        </div>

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

    {/* Modal separado para visualização do PDF */}
    {aso && (
      <Dialog open={showDocumentViewer} onOpenChange={handleCloseDocumentViewer}>
      <DialogContent className="max-w-5xl max-h-[95vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Documento ASO - {aso?.identificador || 'Carregando...'}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Arquivo: {aso?.documentoNome || 'Carregando...'}
          </p>

          {/* PDF via iframe com blob autenticado */}
          {documentBlob && (
            <div className="flex justify-center bg-muted/20 p-4 rounded-lg">
              <iframe
                src={documentBlob}
                width="100%"
                height="500px"
                style={{ border: 'none' }}
                title="Documento ASO PDF"
              />
            </div>
          )}

          <div className="flex justify-end">
            <Button variant="outline" onClick={handleCloseDocumentViewer}>
              Fechar Visualização
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    )}
    </>
  );
};

export default ViewASOModal;
