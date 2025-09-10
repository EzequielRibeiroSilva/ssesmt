import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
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
  MapPin
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import asoService from "../../services/aso.service";

const ViewASOModal = ({ isOpen, onClose, aso }) => {
  const { toast } = useToast();
  const [downloading, setDownloading] = useState(false);

  // Função para baixar documento
  const handleDownload = async () => {
    if (!aso?.documentoPath) {
      toast({
        title: "Aviso",
        description: "Nenhum documento disponível para download",
        variant: "destructive",
      });
      return;
    }

    setDownloading(true);
    try {
      const response = await asoService.downloadASO(aso.id);
      
      if (response.success) {
        // Criar link para download
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', aso.documentoNome || `ASO-${aso.identificador}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        toast({
          title: "Sucesso",
          description: "Documento baixado com sucesso!",
        });
      }
    } catch (error) {
      console.error('Erro ao baixar documento:', error);
      toast({
        title: "Erro",
        description: "Erro ao baixar o documento",
        variant: "destructive",
      });
    } finally {
      setDownloading(false);
    }
  };

  // Função para visualizar documento
  const handleView = async () => {
    if (!aso?.documentoPath) {
      toast({
        title: "Aviso",
        description: "Nenhum documento disponível para visualização",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await asoService.downloadASO(aso.id);
      
      if (response.success) {
        // Abrir PDF em nova aba
        const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
        window.open(url, '_blank');
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Erro ao visualizar documento:', error);
      toast({
        title: "Erro",
        description: "Erro ao visualizar o documento",
        variant: "destructive",
      });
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

  if (!isOpen || !aso) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Stethoscope className="h-5 w-5 text-[#1D493C]" />
            <span>Detalhes do ASO</span>
            <Badge variant="outline" className="font-mono">{aso.identificador}</Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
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

          {/* Documento */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center space-x-2">
                <FileText className="h-4 w-4" />
                <span>Documento ASO</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {aso.documentoPath ? (
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-8 w-8 text-red-600" />
                    <div>
                      <p className="font-medium">{aso.documentoNome || 'Documento ASO'}</p>
                      <p className="text-sm text-gray-500">
                        {aso.documentoTamanho ? `${(aso.documentoTamanho / 1024 / 1024).toFixed(2)} MB` : 'PDF'}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleView}
                      className="flex items-center space-x-1"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Visualizar</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDownload}
                      disabled={downloading}
                      className="flex items-center space-x-1"
                    >
                      <Download className="h-4 w-4" />
                      <span>{downloading ? 'Baixando...' : 'Baixar'}</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500">
                  <FileText className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p>Nenhum documento anexado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Botões */}
        <div className="flex justify-end pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ViewASOModal;
