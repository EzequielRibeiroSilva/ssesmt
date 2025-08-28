import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  FileText,
  Calendar,
  User,
  Building,
  Users,
  Shield,
  HardHat,
  AlertTriangle,
  Download,
  Eye,
  Loader2,
  CheckCircle,
  Clock,
  AlertCircle
} from 'lucide-react';
import pgrService from '@/services/pgr.service';
import api from '@/services/api';

const PGRInfoModal = ({ isOpen, onClose, pgrId }) => {
  const [pgr, setPgr] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [documentBlob, setDocumentBlob] = useState(null);
  const [documentLoading, setDocumentLoading] = useState(false);
  const [showDocumentViewer, setShowDocumentViewer] = useState(false);

  // Carregar dados completos do PGR
  useEffect(() => {
    if (isOpen && pgrId) {
      setLoading(true);
      setError(null);
      
      pgrService.getPGRById(pgrId)
        .then(response => {
          console.log('📋 [PGR INFO] Dados carregados:', response.data);
          setPgr(response.data);
          setLoading(false);
        })
        .catch(error => {
          console.error('🚨 [PGR INFO] Erro ao carregar PGR:', error);
          setError('Erro ao carregar informações do PGR');
          setLoading(false);
        });
    }
  }, [isOpen, pgrId]);

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      ativo: { color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle, label: 'Ativo' },
      vencendo: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock, label: 'Vencendo' },
      vencido: { color: 'bg-red-100 text-red-800 border-red-200', icon: AlertCircle, label: 'Vencido' }
    };
    
    const config = statusConfig[status] || statusConfig.ativo;
    const IconComponent = config.icon;
    
    return (
      <Badge className={`${config.color} flex items-center space-x-1`}>
        <IconComponent className="h-3 w-3" />
        <span>{config.label}</span>
      </Badge>
    );
  };

  // Função para visualizar documento (igual aos certificados)
  const handleViewDocument = async () => {
    if (pgr?.documentoPath) {
      setDocumentLoading(true);
      try {
        // Usar api do axios que tem interceptors de autenticação
        const response = await api.get(`/pgr/${pgr.id}/document`, {
          responseType: 'blob' // Importante para receber blob
        });

        const blob = response.data;
        console.log('✅ [PGR PDF] Blob recebido:', blob.size, 'bytes, tipo:', blob.type);

        // Verificar se é realmente um PDF
        if (blob.type && !blob.type.includes('application/pdf')) {
          throw new Error(`Servidor retornou ${blob.type} em vez de PDF.`);
        }

        const url = URL.createObjectURL(blob);
        setDocumentBlob(url);
        setShowDocumentViewer(true);
        setDocumentLoading(false);
      } catch (error) {
        console.error('🚨 [PGR PDF] Erro ao carregar PDF:', error);
        setDocumentLoading(false);
      }
    }
  };

  const handleDownloadDocument = async () => {
    if (pgr?.documentoPath) {
      try {
        const response = await api.get(`/pgr/${pgr.id}/download`, {
          responseType: 'blob'
        });

        const blob = response.data;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = pgr.documentoNome || `PGR_${pgr.identificador}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
      } catch (error) {
        console.error('Erro ao fazer download:', error);
      }
    }
  };

  const handleCloseDocumentViewer = () => {
    setShowDocumentViewer(false);
    if (documentBlob) {
      URL.revokeObjectURL(documentBlob);
      setDocumentBlob(null);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col" aria-describedby="pgr-info-description">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <span>Informações do PGR</span>
            {pgr && (
              <Badge variant="outline" className="ml-2">
                {pgr.identificador}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div id="pgr-info-description" className="sr-only">
          Modal com informações detalhadas do Programa de Gerenciamento de Riscos (PGR)
        </div>

        <div className="flex-1 overflow-y-auto space-y-6 pr-2">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Carregando informações do PGR...</span>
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

          {!loading && !error && pgr && (
            <>
              {/* Visão Geral */}
              <div className="bg-muted/20 rounded-lg p-4 border">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <Building className="h-5 w-5 mr-2 text-muted-foreground" />
                  Visão geral do PGR
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Identificador:</span>
                      <p className="text-base font-semibold">{pgr.identificador}</p>
                    </div>
                    
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Status:</span>
                      <div className="mt-1">
                        {getStatusBadge(pgr.status)}
                      </div>
                    </div>
                    
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Empresa:</span>
                      <p className="text-base">{pgr.company?.name}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Data de Elaboração:</span>
                      <p className="text-base flex items-center">
                        <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                        {formatDate(pgr.dataElaboracao)}
                      </p>
                    </div>
                    
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Data de Validade:</span>
                      <p className="text-base flex items-center">
                        <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                        {formatDate(pgr.dataValidade)}
                      </p>
                    </div>
                    
                    {pgr.dataProximaRevisao && (
                      <div>
                        <span className="text-sm font-medium text-muted-foreground">Próxima Revisão:</span>
                        <p className="text-base flex items-center">
                          <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                          {formatDate(pgr.dataProximaRevisao)}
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
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">Nome:</span>
                    <p className="text-base font-medium">{pgr.responsavelTecnico}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">Cargo:</span>
                    <p className="text-base">{pgr.cargoResponsavel}</p>
                  </div>
                </div>
              </div>

              {/* Colaboradores Expostos */}
              <div className="bg-muted/10 rounded-lg p-4 border">
                <h3 className="text-lg font-semibold mb-3 flex items-center">
                  <Users className="h-5 w-5 mr-2 text-muted-foreground" />
                  Colaboradores Expostos
                </h3>

                <div className="flex items-center space-x-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-foreground">{pgr.totalExpostos}</div>
                    <div className="text-sm text-muted-foreground">Total de Expostos</div>
                  </div>

                  {pgr.pgrFunctions && pgr.pgrFunctions.length > 0 && (
                    <div className="text-center">
                      <div className="text-2xl font-semibold text-muted-foreground">{pgr.pgrFunctions.length}</div>
                      <div className="text-sm text-muted-foreground">Funções Envolvidas</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Funções e Setores */}
              {pgr.pgrFunctions && pgr.pgrFunctions.length > 0 && (
                <div className="bg-muted/10 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <Building className="h-5 w-5 mr-2 text-muted-foreground" />
                    Funções: {pgr.pgrFunctions.length}
                  </h3>

                  <div className="text-sm text-muted-foreground mb-3">
                    São elas: {pgr.pgrFunctions.map(pf => pf.function?.name).filter(Boolean).join(', ')}
                  </div>

                  <div className="space-y-2">
                    {pgr.pgrFunctions.map((pgrFunction, index) => (
                      <div key={index} className="bg-background rounded p-3 border">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium">{pgrFunction.function?.name}</p>
                            <p className="text-sm text-muted-foreground">
                              Setor: {pgrFunction.sector?.name}
                            </p>
                          </div>
                          <Badge variant="outline">
                            {pgrFunction.numeroColaboradores} colaboradores
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Riscos Identificados */}
              {pgr.pgrRisks && pgr.pgrRisks.length > 0 && (
                <div className="bg-muted/10 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <AlertTriangle className="h-5 w-5 mr-2 text-muted-foreground" />
                    Riscos: {pgr.pgrRisks.length}
                  </h3>

                  <div className="text-sm text-muted-foreground mb-3">
                    São eles: {pgr.pgrRisks.map(pr => pr.risk?.nome).filter(Boolean).join(', ')}
                  </div>

                  <div className="space-y-2">
                    {pgr.pgrRisks.map((pgrRisk, index) => (
                      <div key={index} className="bg-background rounded p-3 border">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-medium">{pgrRisk.risk?.nome}</p>
                            <p className="text-sm text-muted-foreground capitalize">
                              Tipo: {pgrRisk.risk?.tipo}
                            </p>
                            {pgrRisk.medidasControle && (
                              <p className="text-sm mt-1">
                                <span className="font-medium">Medidas:</span> {pgrRisk.medidasControle}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-end space-y-1">
                            {pgrRisk.nivelRisco && (
                              <Badge variant="outline">
                                {pgrRisk.nivelRisco}
                              </Badge>
                            )}
                            <p className="text-xs text-muted-foreground">
                              Função: {pgrRisk.function?.name}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* EPIs Requeridos */}
              {pgr.pgrEquipments && pgr.pgrEquipments.length > 0 && (
                <div className="bg-muted/10 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <HardHat className="h-5 w-5 mr-2 text-muted-foreground" />
                    EPIs: {pgr.pgrEquipments.length}
                  </h3>

                  <div className="text-sm text-muted-foreground mb-3">
                    São eles: {pgr.pgrEquipments.map(pe => pe.equipment?.description).filter(Boolean).join(', ')}
                  </div>

                  <div className="space-y-2">
                    {pgr.pgrEquipments.map((pgrEquipment, index) => (
                      <div key={index} className="bg-background rounded p-3 border">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-medium">{pgrEquipment.equipment?.description}</p>
                            <p className="text-sm text-muted-foreground">
                              CA: {pgrEquipment.equipment?.ca}
                            </p>
                            {pgrEquipment.observacoes && (
                              <p className="text-sm mt-1">
                                <span className="font-medium">Obs:</span> {pgrEquipment.observacoes}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-end space-y-1">
                            <Badge variant={pgrEquipment.obrigatorio ? "default" : "outline"}>
                              {pgrEquipment.obrigatorio ? 'Obrigatório' : 'Opcional'}
                            </Badge>
                            <p className="text-xs text-muted-foreground">
                              Função: {pgrEquipment.function?.name}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Observações */}
              {pgr.observacoes && (
                <div className="bg-muted/10 rounded-lg p-4 border">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-muted-foreground" />
                    Observações
                  </h3>
                  <p className="text-sm leading-relaxed">{pgr.observacoes}</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Visualizador de Documento */}
        {showDocumentViewer && documentBlob && (
          <div className="mt-4 space-y-4">
            <div className="bg-muted/30 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Documento PGR - {pgr.identificador}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Arquivo: {pgr.documentoNome}
              </p>

              {/* PDF via iframe com blob autenticado */}
              <div className="flex justify-center bg-muted/20 p-4 rounded-lg">
                <iframe
                  src={documentBlob}
                  width="100%"
                  height="500px"
                  style={{ border: 'none' }}
                  title="Documento PGR PDF"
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

          {pgr?.documentoPath && (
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
                Visualizar PGR
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PGRInfoModal;
