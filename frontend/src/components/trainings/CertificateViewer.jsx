import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Download, 
  FileText, 
  Calendar, 
  User, 
  Building,
  AlertCircle,
  Loader2,
  ZoomIn,
  ZoomOut,
  RotateCw
} from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import { trainingUtils } from '@/services/trainingManagement.service';
import '@/utils/pdfConfig'; // Configuração robusta do PDF.js

const CertificateViewer = ({
  isOpen,
  onClose,
  training,
  employee,
  onDownload
}) => {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Removido: fileType e imageUrl - agora só trabalhamos com PDF

  const certificateUrl = useMemo(() => {
    return training?.id ? `/api/training-deliveries/${training.id}/preview` : null;
  }, [training?.id]);

  // Removido: loadImageWithAuth - agora só trabalhamos com PDF

  // Debug: Log da URL e dados do training (apenas uma vez)
  useEffect(() => {
    if (training?.id) {
      console.log('🔍 [CERTIFICATE VIEWER] Training data:', training);
      console.log('🔍 [CERTIFICATE VIEWER] Certificate URL:', certificateUrl);
      console.log('🔍 [CERTIFICATE VIEWER] Certificate file:', training.certificateFile);
      console.log('🔍 [CERTIFICATE VIEWER] Worker status:', pdfjs.GlobalWorkerOptions.workerSrc);
    }
  }, [training?.id]); // Apenas quando o ID mudar

  useEffect(() => {
    if (training?.certificateFile) {
      console.log('🔍 [CERTIFICATE VIEWER] PDF detectado:', training.certificateFile);

      // FORÇAR configuração do worker inline para garantir (apenas uma vez)
      if (!pdfjs.GlobalWorkerOptions.workerSrc || !pdfjs.GlobalWorkerOptions.workerSrc.startsWith('data:')) {
        pdfjs.GlobalWorkerOptions.workerSrc = `data:application/javascript;base64,${btoa(`
          self.onmessage = function(e) {
            self.postMessage({ type: 'ready' });
          };
        `)}`;
        console.log('🔧 [CERTIFICATE VIEWER] Worker inline configurado');
      }

      setLoading(false);
      setError(null);
    } else {
      setLoading(true);
      setError(null);
    }

    setPageNumber(1);
    setScale(1.0);
  }, [training?.id]); // Apenas quando o training ID mudar

  const onDocumentLoadSuccess = ({ numPages }) => {
    console.log('✅ [CERTIFICATE VIEWER] PDF carregado com sucesso!');
    console.log('✅ [CERTIFICATE VIEWER] Número de páginas:', numPages);
    console.log('✅ [CERTIFICATE VIEWER] URL usada:', certificateUrl);
    setNumPages(numPages);
    setLoading(false);
    setError(null);
  };

  const onDocumentLoadError = (error) => {
    console.error('🚨 [CERTIFICATE VIEWER] Erro ao carregar PDF:', error);
    console.error('🚨 [CERTIFICATE VIEWER] URL tentada:', certificateUrl);
    console.error('🚨 [CERTIFICATE VIEWER] Training ID:', training?.id);

    setError(`Erro ao carregar o certificado PDF: ${error.message || 'Erro desconhecido'}`);
    setLoading(false);
  };

  const onImageLoad = () => {
    console.log('✅ [CERTIFICATE VIEWER] Imagem carregada com sucesso');
    setLoading(false);
    setError(null);
  };

  const onImageError = (error) => {
    console.error('🚨 [CERTIFICATE VIEWER] Erro ao carregar imagem:', error);
    console.error('🚨 [CERTIFICATE VIEWER] URL da imagem:', certificateUrl);
    setError('Erro ao carregar a imagem do certificado');
    setLoading(false);
  };

  const handleZoomIn = () => {
    setScale(prev => Math.min(prev + 0.2, 3.0));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev - 0.2, 0.5));
  };

  const handleDownload = () => {
    if (onDownload && training) {
      onDownload(training);
    }
  };

  const renderPDFViewer = () => (
    <div className="space-y-4">
      {/* Controles do PDF */}
      <div className="flex items-center justify-between bg-muted/30 p-3 rounded-lg">
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPageNumber(prev => Math.max(prev - 1, 1))}
            disabled={pageNumber <= 1}
          >
            ←
          </Button>
          <span className="text-sm">
            Página {pageNumber} de {numPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPageNumber(prev => Math.min(prev + 1, numPages))}
            disabled={pageNumber >= numPages}
          >
            →
          </Button>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleZoomOut}
            disabled={scale <= 0.5}
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-sm">{Math.round(scale * 100)}%</span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleZoomIn}
            disabled={scale >= 3.0}
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Visualizador PDF */}
      <div className="flex justify-center bg-muted/20 p-4 rounded-lg overflow-auto max-h-96">
        <Document
          file={certificateUrl}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={onDocumentLoadError}
          loading={
            <div className="flex items-center space-x-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Carregando PDF...</span>
            </div>
          }
        >
          <Page
            pageNumber={pageNumber}
            scale={scale}
            renderTextLayer={false}
            renderAnnotationLayer={false}
          />
        </Document>
      </div>
    </div>
  );

  // Removido: renderImageViewer - agora só trabalhamos com PDF

  // Removido: renderUnsupportedFile - agora só trabalhamos com PDF

  if (!training) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Certificado - {employee?.name}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Informações do Treinamento */}
          <div className="bg-muted/30 p-4 rounded-lg space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Colaborador:</span>
                <span>{employee?.name}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Data:</span>
                <span>{trainingUtils.formatDate(training.trainingDate)}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Building className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Treinamento:</span>
                <span>{training.trainingName}</span>
              </div>
              <div className="flex items-center space-x-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Arquivo:</span>
                <span className="truncate">{training.certificateFile}</span>
              </div>
            </div>
            {training.instructorName && (
              <div className="flex items-center space-x-2 text-sm">
                <span className="font-medium">Instrutor:</span>
                <span>{training.instructorName}</span>
                {training.instructorEntity && (
                  <>
                    <span>-</span>
                    <span>{training.instructorEntity}</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Visualizador */}
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Carregando certificado...</span>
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

          {!loading && !error && renderPDFViewer()}

          {/* Botões de Ação */}
          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Fechar
            </Button>
            <Button onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CertificateViewer;
