import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import api from '../../services/api';
import {
  Stethoscope,
  FileText,
  Calendar,
  User,
  Building,
  Users,
  TestTube,
  Shield,
  AlertCircle,
  Download,
  Loader2,
  CheckCircle,
  Clock,
  Edit,
  Eye
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import pcmsoService from '@/services/pcmso.service';

const PCMSOInfoModal = ({ isOpen, onClose, pcmsoId, onEdit }) => {
  const [pcmso, setPcmso] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [examTypes, setExamTypes] = useState([]);
  const [loadingExamTypes, setLoadingExamTypes] = useState(false);
  const [documentBlob, setDocumentBlob] = useState(null);
  const [documentLoading, setDocumentLoading] = useState(false);
  const [showDocumentViewer, setShowDocumentViewer] = useState(false);


  const { toast } = useToast();

  // Função para visualizar documento (igual ao PGR)
  const handleViewDocument = async () => {
    if (pcmso?.documentoPath) {
      setDocumentLoading(true);
      try {
        const response = await api.get(`/pcmso/${pcmso.id}/document`, {
          responseType: 'blob'
        });

        const blob = response.data;
        console.log('✅ [PCMSO PDF] Blob recebido:', blob.size, 'bytes, tipo:', blob.type);

        if (blob.type && !blob.type.includes('application/pdf')) {
          throw new Error(`Servidor retornou ${blob.type} em vez de PDF.`);
        }

        const url = URL.createObjectURL(blob);
        setDocumentBlob(url);
        setShowDocumentViewer(true);
        setDocumentLoading(false);
      } catch (error) {
        console.error('🚨 [PCMSO PDF] Erro ao carregar PDF:', error);
        setDocumentLoading(false);
        toast({
          variant: "destructive",
          title: "Erro ao carregar documento",
          description: "Não foi possível carregar o documento para visualização."
        });
      }
    }
  };

  // Função para fechar visualizador de documento
  const handleCloseDocumentViewer = () => {
    if (documentBlob) {
      URL.revokeObjectURL(documentBlob);
      setDocumentBlob(null);
    }
    setShowDocumentViewer(false);
  };

  // Funções auxiliares
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('pt-BR');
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

  // Buscar tipos de exames associados ao PCMSO
  const fetchExamTypes = async () => {
    try {
      setLoadingExamTypes(true);

      // Verificar se temos dados do PCMSO
      if (!pcmso) {
        console.log('🔍 [PCMSO INFO] Aguardando dados do PCMSO...');
        setExamTypes([]);
        return;
      }

      console.log('🔍 [PCMSO INFO] Processando exames do PCMSO:', pcmso.identificador);
      console.log('🔍 [PCMSO INFO] Exames por setor disponíveis:', pcmso.sectorExams);
      console.log('🔍 [PCMSO INFO] Exames por função disponíveis:', pcmso.functionExams);

      // Criar um mapa de todos os tipos de exames para referência
      const allExamTypesResponse = await api.get('/exam-types');
      const allExamTypes = allExamTypesResponse.data.success ? allExamTypesResponse.data.data : [];

      // Criar um mapa para busca rápida por ID
      const examTypesMap = {};
      allExamTypes.forEach(exam => {
        examTypesMap[exam.id] = exam;
      });

      // Extrair os exames selecionados do PCMSO
      const selectedExams = [];

      // Adicionar exames por setor
      if (pcmso.sectorExams && pcmso.sectorExams.length > 0) {
        pcmso.sectorExams.forEach(sectorExam => {
          const examType = examTypesMap[sectorExam.examTypeId];
          if (examType) {
            selectedExams.push({
              ...examType,
              associationType: 'setor',
              associationName: sectorExam.sector?.name || 'Setor não identificado',
              periodicidade: sectorExam.periodicidade,
              obrigatorio: sectorExam.obrigatorio,
              tiposASOAplicaveis: sectorExam.tiposASOAplicaveis,
              observacoes: sectorExam.observacoes
            });
          }
        });
      }

      // Adicionar exames por função
      if (pcmso.functionExams && pcmso.functionExams.length > 0) {
        pcmso.functionExams.forEach(functionExam => {
          const examType = examTypesMap[functionExam.examTypeId];
          if (examType) {
            selectedExams.push({
              ...examType,
              associationType: 'funcao',
              associationName: functionExam.function?.name || 'Função não identificada',
              periodicidade: functionExam.periodicidade,
              obrigatorio: functionExam.obrigatorio,
              tiposASOAplicaveis: functionExam.tiposASOAplicaveis,
              observacoes: functionExam.observacoes
            });
          }
        });
      }

      console.log('🔍 [PCMSO INFO] Exames selecionados processados:', selectedExams.length);

      setExamTypes(selectedExams);
    } catch (error) {
      console.error('Erro ao buscar exames do PCMSO:', error);
    } finally {
      setLoadingExamTypes(false);
    }
  };

  // Carregar dados do PCMSO quando modal abrir
  useEffect(() => {
    if (isOpen && pcmsoId) {
      loadPCMSO();
    }
  }, [isOpen, pcmsoId]);

  // Carregar exames quando PCMSO for carregado
  useEffect(() => {
    if (pcmso) {
      fetchExamTypes();
    }
  }, [pcmso]);

  const loadPCMSO = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔍 [PCMSO INFO] Carregando PCMSO ID:', pcmsoId);

      const response = await pcmsoService.getPCMSOById(pcmsoId);
      
      if (response.success) {
        setPcmso(response.data);
        console.log('✅ [PCMSO INFO] PCMSO carregado:', response.data.identificador);
        console.log('🔍 [PCMSO INFO] Dados completos recebidos:', response.data);
        console.log('🔍 [PCMSO INFO] Exames por setor:', response.data.sectorExams);
        console.log('🔍 [PCMSO INFO] Exames por função:', response.data.functionExams);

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

  // Função para download do documento
  const handleDownloadDocument = async () => {
    if (pcmso?.documentoPath) {
      try {
        const response = await api.get(`/pcmso/${pcmso.id}/download`, {
          responseType: 'blob'
        });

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
        console.error('Erro no download:', error);
        toast({
          title: "Erro",
          description: "Não foi possível fazer o download do documento",
          variant: "destructive",
        });
      }
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col" aria-describedby="pcmso-info-description">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center space-x-2">
              <Stethoscope className="h-5 w-5 text-muted-foreground" />
              <span>Informações do PCMSO</span>
              {pcmso && (
                <Badge variant="outline" className="ml-2">
                  {pcmso.identificador}
                </Badge>
              )}
            </DialogTitle>

            <div className="flex items-center gap-2">
              {pcmso && onEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onClose(); // Fechar modal primeiro
                    onEdit(pcmso); // Depois abrir edição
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
              <div className="bg-muted/20 rounded-lg p-4 border">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-muted-foreground" />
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
              <div className="bg-muted/20 rounded-lg p-4 border">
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
              <div className="bg-muted/20 rounded-lg p-4 border">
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
              <div className="bg-muted/20 rounded-lg p-4 border">
                <h3 className="text-lg font-semibold mb-3 flex items-center">
                  <TestTube className="h-5 w-5 mr-2 text-muted-foreground" />
                  Exames por Setor
                </h3>

                {loadingExamTypes ? (
                  <div className="text-center py-6">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Carregando exames...</p>
                  </div>
                ) : examTypes.filter(exam => exam.associationType === 'setor').length > 0 ? (
                  <div className="space-y-3">
                    {examTypes.filter(exam => exam.associationType === 'setor').map((examType, index) => (
                      <div key={`setor-${examType.id}-${index}`} className="bg-background rounded p-3 border">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-base">{examType.nome}</p>
                              <CheckCircle className="h-4 w-4 text-muted-foreground" />
                            </div>
                            {examType.descricao && (
                              <p className="text-sm text-muted-foreground mt-1">{examType.descricao}</p>
                            )}
                            <div className="flex items-center gap-2 mt-1">
                              {examType.categoria && (
                                <Badge variant="outline" className="text-xs">
                                  {examType.categoria}
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-xs">
                                {examType.associationName}
                              </Badge>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge variant="outline">
                              Configurado
                            </Badge>
                            <p className="text-sm text-muted-foreground mt-1">
                              {getPeriodicidadeLabel(examType.periodicidade)}
                            </p>
                          </div>
                        </div>

                        {examType.tiposASOAplicaveis && examType.tiposASOAplicaveis.length > 0 && (
                          <div className="mt-2">
                            <p className="text-xs text-muted-foreground mb-1">Tipos de ASO:</p>
                            <div className="flex flex-wrap gap-1">
                              {examType.tiposASOAplicaveis.map((tipo, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {tipo.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {examType.observacoes && (
                          <div className="mt-2">
                            <p className="text-xs text-muted-foreground mb-1">Observações:</p>
                            <p className="text-sm">{examType.observacoes}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <TestTube className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">Nenhum exame configurado para setores</p>
                  </div>
                )}
              </div>

              {/* Exames por Função */}
              <div className="bg-muted/20 rounded-lg p-4 border">
                <h3 className="text-lg font-semibold mb-3 flex items-center">
                  <Shield className="h-5 w-5 mr-2 text-muted-foreground" />
                  Exames por Função
                </h3>

                {loadingExamTypes ? (
                  <div className="text-center py-6">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Carregando exames...</p>
                  </div>
                ) : examTypes.filter(exam => exam.associationType === 'funcao').length > 0 ? (
                  <div className="space-y-3">
                    {examTypes.filter(exam => exam.associationType === 'funcao').map((examType, index) => (
                      <div key={`funcao-${examType.id}-${index}`} className="bg-background rounded p-3 border">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-base">{examType.nome}</p>
                              <CheckCircle className="h-4 w-4 text-muted-foreground" />
                            </div>
                            {examType.descricao && (
                              <p className="text-sm text-muted-foreground mt-1">{examType.descricao}</p>
                            )}
                            <div className="flex items-center gap-2 mt-1">
                              {examType.categoria && (
                                <Badge variant="outline" className="text-xs">
                                  {examType.categoria}
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-xs">
                                {examType.associationName}
                              </Badge>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge variant="outline">
                              Configurado
                            </Badge>
                            <p className="text-sm text-muted-foreground mt-1">
                              {getPeriodicidadeLabel(examType.periodicidade)}
                            </p>
                          </div>
                        </div>

                        {examType.tiposASOAplicaveis && examType.tiposASOAplicaveis.length > 0 && (
                          <div className="mt-2">
                            <p className="text-xs text-muted-foreground mb-1">Tipos de ASO:</p>
                            <div className="flex flex-wrap gap-1">
                              {examType.tiposASOAplicaveis.map((tipo, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {tipo.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {examType.observacoes && (
                          <div className="mt-2">
                            <p className="text-xs text-muted-foreground mb-1">Observações:</p>
                            <p className="text-sm">{examType.observacoes}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <Shield className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">Nenhum exame configurado para funções</p>
                  </div>
                )}
              </div>

              {/* Observações */}
              {pcmso.observacoes && (
                <div className="bg-muted/20 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2 text-muted-foreground" />
                    Observações
                  </h3>
                  <p className="text-base whitespace-pre-wrap">{pcmso.observacoes}</p>
                </div>
              )}

              {/* Documento */}
              {pcmso.documentoPath && (
                <div className="bg-muted/20 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-muted-foreground" />
                    Documento
                  </h3>

                  <div className="flex items-center p-3 bg-background rounded border">
                    <div>
                      <p className="font-medium">{pcmso.documentoNome || 'Documento PCMSO'}</p>
                      <p className="text-sm text-muted-foreground">PDF</p>
                    </div>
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

        {/* Visualizador de Documento */}
        {showDocumentViewer && documentBlob && (
          <div className="mt-4 space-y-4">
            <div className="bg-muted/30 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Documento PCMSO - {pcmso.identificador}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Arquivo: {pcmso.documentoNome}
              </p>

              {/* PDF via iframe com blob autenticado */}
              <div className="flex justify-center bg-muted/20 p-4 rounded-lg">
                <iframe
                  src={documentBlob}
                  width="100%"
                  height="500px"
                  style={{ border: 'none' }}
                  title="Documento PCMSO PDF"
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

          {pcmso?.documentoPath ? (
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
                Visualizar PCMSO
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum documento disponível para este PCMSO
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PCMSOInfoModal;
