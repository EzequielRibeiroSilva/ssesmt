import React, { useState, useRef } from 'react';
import PropTypes from 'prop-types';
import { useAuth } from '@/context/AuthContext';
import { useUnit } from '@/context/UnitContext';
import { toast } from 'sonner';

// ShadCN UI Components
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";

// Icons
import {
  Upload,
  Download,
  FileText,
  CheckCircle,
  AlertTriangle,
  X,
  FileSpreadsheet,
  Users,
  Eye,
  RefreshCw,
  Info
} from 'lucide-react';

// Services
import { bulkImportService } from '@/services/bulkImport.service';

const BulkImportModal = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useAuth();
  const { selectedUnit } = useUnit();
  const fileInputRef = useRef(null);

  // Debug: Log da unidade selecionada
  React.useEffect(() => {
    if (isOpen) {
      console.log('🔍 BulkImportModal aberto:', {
        user: user?.email,
        selectedUnit: selectedUnit,
        hasUnitId: !!selectedUnit?.id
      });
    }
  }, [isOpen, user, selectedUnit]);

  // Estados principais
  const [currentStep, setCurrentStep] = useState('upload'); // upload, preview, processing, complete
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadData, setUploadData] = useState(null);
  const [validationData, setValidationData] = useState(null);
  const [importProgress, setImportProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  // Reset do modal
  const resetModal = () => {
    setCurrentStep('upload');
    setSelectedFile(null);
    setUploadData(null);
    setValidationData(null);
    setImportProgress(0);
    setIsProcessing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Fechar modal
  const handleClose = () => {
    if (!isProcessing) {
      resetModal();
      onClose();
    }
  };

  // Download de template
  const handleDownloadTemplate = async (format = 'xlsx') => {
    try {
      const response = await bulkImportService.downloadTemplate(format);
      
      // Criar URL para download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `template_importacao_colaboradores.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success(`Template ${format.toUpperCase()} baixado com sucesso!`);
    } catch (error) {
      console.error('Erro ao baixar template:', error);
      toast.error('Erro ao baixar template. Tente novamente.');
    }
  };

  // Seleção de arquivo
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validar tipo de arquivo
    const allowedTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error('Tipo de arquivo não suportado. Use apenas CSV ou XLSX.');
      return;
    }

    // Validar tamanho (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Arquivo muito grande. Tamanho máximo: 10MB.');
      return;
    }

    setSelectedFile(file);
  };

  // Upload e validação inicial
  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Selecione um arquivo para continuar.');
      return;
    }

    if (!selectedUnit?.id) {
      console.error('❌ Unidade não selecionada:', selectedUnit);
      toast.error('Nenhuma unidade selecionada. Selecione uma unidade antes de continuar.');
      return;
    }

    console.log('🚀 Iniciando upload:', {
      fileName: selectedFile.name,
      fileSize: selectedFile.size,
      fileType: selectedFile.type,
      unitId: selectedUnit.id,
      unitName: selectedUnit.name
    });

    setIsProcessing(true);

    try {
      const result = await bulkImportService.uploadFile(selectedFile, selectedUnit.id);

      if (result.success) {
        setUploadData(result.data);
        setCurrentStep('preview');
        toast.success('Arquivo processado com sucesso!');
      } else {
        toast.error(result.message || 'Erro no processamento do arquivo.');
      }
    } catch (error) {
      console.error('Erro no upload:', error);
      toast.error('Erro no upload do arquivo. Verifique o formato e tente novamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Validação detalhada
  const handleValidation = async () => {
    if (!uploadData?.uploadId) return;

    setIsProcessing(true);
    
    try {
      const result = await bulkImportService.validateData(uploadData.uploadId);
      
      if (result.success) {
        setValidationData(result.data);
        setCurrentStep('preview');
        toast.success('Validação concluída!');
      } else {
        toast.error(result.message || 'Erro na validação dos dados.');
      }
    } catch (error) {
      console.error('Erro na validação:', error);
      toast.error('Erro na validação. Tente novamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Confirmar importação
  const handleConfirmImport = async () => {
    if (!uploadData?.uploadId) return;

    setIsProcessing(true);
    setCurrentStep('processing');
    setImportProgress(0);

    try {
      // Simular progresso
      const progressInterval = setInterval(() => {
        setImportProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + Math.random() * 10;
        });
      }, 500);

      const result = await bulkImportService.confirmImport(uploadData.uploadId, {
        sendEmails: true
      });

      clearInterval(progressInterval);
      setImportProgress(100);

      if (result.success) {
        setCurrentStep('complete');
        toast.success(`Importação concluída! ${result.data.recordsSuccess} colaboradores importados.`);
        
        // Chamar callback de sucesso após 2 segundos
        setTimeout(() => {
          onSuccess();
          handleClose();
        }, 2000);
      } else {
        toast.error(result.message || 'Erro na importação.');
        setCurrentStep('preview');
      }
    } catch (error) {
      console.error('Erro na importação:', error);
      toast.error('Erro na importação. Tente novamente.');
      setCurrentStep('preview');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5" />
            <span>Importação em Massa de Colaboradores</span>
          </DialogTitle>
          <DialogDescription>
            Importe múltiplos colaboradores usando arquivos CSV ou XLSX
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Progress Steps */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className={`flex items-center space-x-2 ${
                currentStep === 'upload' ? 'text-[#1D493C]' :
                ['preview', 'processing', 'complete'].includes(currentStep) ? 'text-[#1D493C]' : 'text-muted-foreground'
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  currentStep === 'upload' ? 'bg-[#1D493C] text-white' :
                  ['preview', 'processing', 'complete'].includes(currentStep) ? 'bg-[#1D493C] text-white' : 'bg-muted'
                }`}>
                  {['preview', 'processing', 'complete'].includes(currentStep) ? 
                    <CheckCircle className="h-4 w-4" /> : '1'
                  }
                </div>
                <span className="text-sm font-medium">Upload</span>
              </div>

              <div className={`w-8 h-0.5 ${
                ['preview', 'processing', 'complete'].includes(currentStep) ? 'bg-[#1D493C]' : 'bg-muted'
              }`} />

              <div className={`flex items-center space-x-2 ${
                currentStep === 'preview' ? 'text-[#1D493C]' :
                ['processing', 'complete'].includes(currentStep) ? 'text-[#1D493C]' : 'text-muted-foreground'
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  currentStep === 'preview' ? 'bg-[#1D493C] text-white' :
                  ['processing', 'complete'].includes(currentStep) ? 'bg-[#1D493C] text-white' : 'bg-muted'
                }`}>
                  {['processing', 'complete'].includes(currentStep) ? 
                    <CheckCircle className="h-4 w-4" /> : '2'
                  }
                </div>
                <span className="text-sm font-medium">Validação</span>
              </div>

              <div className={`w-8 h-0.5 ${
                ['processing', 'complete'].includes(currentStep) ? 'bg-[#1D493C]' : 'bg-muted'
              }`} />

              <div className={`flex items-center space-x-2 ${
                currentStep === 'processing' ? 'text-[#1D493C]' :
                currentStep === 'complete' ? 'text-[#1D493C]' : 'text-muted-foreground'
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  currentStep === 'processing' ? 'bg-[#1D493C] text-white' :
                  currentStep === 'complete' ? 'bg-[#1D493C] text-white' : 'bg-muted'
                }`}>
                  {currentStep === 'complete' ? 
                    <CheckCircle className="h-4 w-4" /> : '3'
                  }
                </div>
                <span className="text-sm font-medium">Importação</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Content based on current step */}
          {currentStep === 'upload' && (
            <UploadStep
              selectedFile={selectedFile}
              onFileSelect={handleFileSelect}
              onUpload={handleUpload}
              onDownloadTemplate={handleDownloadTemplate}
              isProcessing={isProcessing}
              fileInputRef={fileInputRef}
            />
          )}

          {currentStep === 'preview' && uploadData && (
            <PreviewStep
              uploadData={uploadData}
              validationData={validationData}
              onConfirm={handleConfirmImport}
              onBack={() => setCurrentStep('upload')}
              isProcessing={isProcessing}
              selectedUnit={selectedUnit}
            />
          )}

          {currentStep === 'processing' && (
            <ProcessingStep
              progress={importProgress}
              uploadData={uploadData}
            />
          )}

          {currentStep === 'complete' && (
            <CompleteStep
              uploadData={uploadData}
              onClose={handleClose}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Componente da etapa de upload
const UploadStep = ({ selectedFile, onFileSelect, onUpload, onDownloadTemplate, isProcessing, fileInputRef }) => (
  <div className="space-y-6">
    {/* Download Templates */}
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Download className="h-4 w-4" />
          <span>1. Baixar Template</span>
        </CardTitle>
        <CardDescription>
          Baixe o template para preencher com os dados dos colaboradores
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="outline"
            onClick={() => onDownloadTemplate('xlsx')}
            className="flex items-center space-x-2"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Template Excel (.xlsx)</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => onDownloadTemplate('csv')}
            className="flex items-center space-x-2"
          >
            <FileText className="h-4 w-4" />
            <span>Template CSV (.csv)</span>
          </Button>
        </div>
        <Alert className="mt-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Importante:</strong> Use apenas os templates fornecidos para garantir a compatibilidade.
            Máximo de 1000 colaboradores por arquivo.
          </AlertDescription>
        </Alert>
        <Alert className="mt-3">
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>Coluna PCD:</strong> Use <code>true</code> para Sim e <code>false</code> para Não.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>

    {/* File Upload */}
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Upload className="h-4 w-4" />
          <span>2. Selecionar Arquivo</span>
        </CardTitle>
        <CardDescription>
          Escolha o arquivo preenchido com os dados dos colaboradores
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={onFileSelect}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <div className="space-y-2">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Clique para selecionar arquivo</p>
                  <p className="text-xs text-muted-foreground">CSV, XLSX ou XLS (máx. 10MB)</p>
                </div>
              </div>
            </label>
          </div>

          {selectedFile && (
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <div className="flex items-center space-x-2">
                <FileText className="h-4 w-4" />
                <span className="text-sm font-medium">{selectedFile.name}</span>
                <Badge variant="secondary">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  fileInputRef.current.value = '';
                  onFileSelect({ target: { files: [] } });
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          <Button
            onClick={onUpload}
            disabled={!selectedFile || isProcessing}
            className="w-full"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Processando arquivo...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Processar Arquivo
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  </div>
);

// Componente da etapa de preview
const PreviewStep = ({ uploadData, validationData, onConfirm, onBack, isProcessing, selectedUnit }) => (
  <div className="space-y-6">
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Eye className="h-4 w-4" />
          <span>Resumo da Importação</span>
        </CardTitle>
        <CardDescription>
          Revise os dados antes de confirmar a importação
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-slate-50 rounded-lg">
            <div className="text-2xl font-bold text-slate-700">{uploadData.summary?.totalRecords || 0}</div>
            <div className="text-sm text-slate-600">Colaboradores</div>
          </div>
          <div className="text-center p-3 bg-emerald-50 rounded-lg">
            <div className="text-2xl font-bold text-emerald-700">{uploadData.summary?.validRecords || 0}</div>
            <div className="text-sm text-emerald-600">Válidos</div>
          </div>
          <div className="text-center p-3 bg-rose-50 rounded-lg">
            <div className="text-2xl font-bold text-rose-700">{uploadData.summary?.invalidRecords || 0}</div>
            <div className="text-sm text-rose-600">Inválidos</div>
          </div>
          <div className="text-center p-3 bg-amber-50 rounded-lg">
            <div className="text-2xl font-bold text-amber-700">{uploadData.summary?.warnings || 0}</div>
            <div className="text-sm text-amber-600">Avisos</div>
          </div>
        </div>

        {uploadData.summary?.invalidRecords > 0 && (
          <Alert className="mt-4 border-amber-200 bg-amber-50">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              <strong>Atenção:</strong> Existem {uploadData.summary.invalidRecords} colaborador(es) com erros que não serão importados.
              Apenas os {uploadData.summary.validRecords} colaborador(es) válidos serão processados.
            </AlertDescription>
          </Alert>
        )}

        {uploadData.validationReport && uploadData.validationReport.filter(r => r.status === 'error' || r.status === 'duplicate').length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium mb-3 text-slate-700 flex items-center">
              <AlertTriangle className="h-4 w-4 mr-2 text-rose-600" />
              Detalhes dos Erros Encontrados:
            </h4>
            <div className="max-h-48 overflow-y-auto space-y-2 border rounded-lg p-3 bg-slate-50">
              {uploadData.validationReport
                .filter(record => record.status === 'error' || record.status === 'duplicate')
                .slice(0, 10)
                .map((record, index) => (
                <div key={index} className="text-sm bg-white border border-rose-200 p-3 rounded-md">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-medium text-slate-700 mb-1">
                        Linha {record.line}: {record.data?.nome || 'Colaborador não identificado'}
                      </div>
                      <div className="space-y-1 mb-2">
                        {record.errors?.map((error, errorIndex) => (
                          <div key={errorIndex} className="text-rose-700 text-sm">
                            • {error}
                          </div>
                        ))}
                      </div>
                      {record.data && (
                        <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-2 rounded">
                          {record.data.cpf && <div><span className="font-medium">CPF:</span> {record.data.cpf}</div>}
                          {record.data.matricula && <div><span className="font-medium">Matrícula:</span> {record.data.matricula}</div>}
                          {record.data.setor && <div><span className="font-medium">Setor:</span> {record.data.setor}</div>}
                          {record.data.funcao && <div><span className="font-medium">Função:</span> {record.data.funcao}</div>}
                          {record.data.email && <div><span className="font-medium">Email:</span> {record.data.email}</div>}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {uploadData.validationReport.filter(r => r.status === 'error' || r.status === 'duplicate').length > 10 && (
                <div className="text-sm text-slate-600 text-center py-2 border-t">
                  Mostrando primeiros 10 erros de {uploadData.validationReport.filter(r => r.status === 'error' || r.status === 'duplicate').length} total
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>

    {/* Aviso de confirmação da unidade */}
    <Alert className="border-blue-200 bg-blue-50">
      <Info className="h-4 w-4 text-blue-600" />
      <AlertDescription className="text-blue-800">
        <strong>Atenção:</strong> Os colaboradores serão cadastrados na unidade <strong>{selectedUnit?.name || 'selecionada'}</strong>.
        Certifique-se de que esta é a unidade correta antes de confirmar a importação.
      </AlertDescription>
    </Alert>

    <div className="flex justify-between">
      <Button variant="outline" onClick={onBack} disabled={isProcessing}>
        Voltar
      </Button>
      <Button
        onClick={onConfirm}
        disabled={isProcessing || uploadData.summary?.validRecords === 0}
      >
        {isProcessing ? (
          <>
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            Iniciando importação...
          </>
        ) : (
          <>
            <CheckCircle className="h-4 w-4 mr-2" />
            Confirmar Importação na Unidade {selectedUnit?.name || ''}
          </>
        )}
      </Button>
    </div>
  </div>
);

// Componente da etapa de processamento
const ProcessingStep = ({ progress, uploadData }) => (
  <div className="space-y-6 text-center">
    <div className="space-y-4">
      <div className="mx-auto w-16 h-16 bg-[#1D493C]/10 rounded-full flex items-center justify-center">
        <RefreshCw className="h-8 w-8 text-[#1D493C] animate-spin" />
      </div>
      <div>
        <h3 className="text-lg font-semibold">Importando colaboradores...</h3>
        <p className="text-muted-foreground">
          Processando {uploadData.summary?.validRecords || 0} colaboradores
        </p>
      </div>
    </div>

    <div className="space-y-2">
      <Progress value={progress} className="w-full" />
      <p className="text-sm text-muted-foreground">{Math.round(progress)}% concluído</p>
    </div>

    <Alert>
      <AlertTriangle className="h-4 w-4" />
      <AlertDescription>
        Não feche esta janela durante o processamento.
        Os colaboradores receberão emails de confirmação automaticamente.
      </AlertDescription>
    </Alert>
  </div>
);

// Componente da etapa de conclusão
const CompleteStep = ({ uploadData, onClose }) => (
  <div className="space-y-6 text-center">
    <div className="space-y-4">
      <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
        <CheckCircle className="h-8 w-8 text-green-600" />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-green-600">Importação Concluída!</h3>
        <p className="text-muted-foreground">
          {uploadData.summary?.validRecords || 0} colaboradores foram importados com sucesso
        </p>
      </div>
    </div>

    <Alert>
      <CheckCircle className="h-4 w-4" />
      <AlertDescription>
        Os colaboradores importados receberão emails de confirmação sobre a criação de suas fichas de EPI.
        A página será atualizada automaticamente.
      </AlertDescription>
    </Alert>

    <Button onClick={onClose} className="w-full">
      Fechar
    </Button>
  </div>
);

BulkImportModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func.isRequired,
};

export default BulkImportModal;
