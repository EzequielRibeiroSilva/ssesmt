import React, { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileText, Download, Loader2 } from 'lucide-react';

// Configuração simples do PDF.js
pdfjs.GlobalWorkerOptions.workerSrc = `data:application/javascript;base64,${btoa(`
  self.onmessage = function(e) {
    self.postMessage({ type: 'ready' });
  };
`)}`;

const SimplePDFViewer = ({ isOpen, onClose, training, employee }) => {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const certificateUrl = training?.id 
    ? `/api/training-deliveries/${training.id}/preview`
    : null;

  const onDocumentLoadSuccess = ({ numPages }) => {
    console.log('✅ PDF carregado com sucesso! Páginas:', numPages);
    setNumPages(numPages);
    setLoading(false);
    setError(null);
  };

  const onDocumentLoadError = (error) => {
    console.error('🚨 Erro ao carregar PDF:', error);
    setError('Erro ao carregar PDF');
    setLoading(false);
  };

  const handleDownload = () => {
    if (certificateUrl) {
      window.open(certificateUrl, '_blank');
    }
  };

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
          {/* Informações básicas */}
          <div className="bg-muted/30 p-4 rounded-lg">
            <h3 className="font-semibold">{training.trainingName}</h3>
            <p className="text-sm text-muted-foreground">
              Data: {new Date(training.trainingDate).toLocaleDateString('pt-BR')}
            </p>
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Carregando certificado...</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="text-center py-8">
              <p className="text-destructive">{error}</p>
              <Button onClick={handleDownload} className="mt-4">
                <Download className="h-4 w-4 mr-2" />
                Baixar PDF
              </Button>
            </div>
          )}

          {/* PDF Viewer */}
          {!loading && !error && certificateUrl && (
            <div className="flex justify-center bg-muted/20 p-4 rounded-lg">
              <Document
                file={certificateUrl}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={onDocumentLoadError}
              >
                <Page 
                  pageNumber={pageNumber}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                />
              </Document>
            </div>
          )}

          {/* Controls */}
          {numPages && (
            <div className="flex justify-between items-center">
              <Button
                variant="outline"
                onClick={() => setPageNumber(prev => Math.max(prev - 1, 1))}
                disabled={pageNumber <= 1}
              >
                Anterior
              </Button>
              <span>Página {pageNumber} de {numPages}</span>
              <Button
                variant="outline"
                onClick={() => setPageNumber(prev => Math.min(prev + 1, numPages))}
                disabled={pageNumber >= numPages}
              >
                Próxima
              </Button>
            </div>
          )}

          {/* Download Button */}
          <div className="flex justify-end">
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

export default SimplePDFViewer;
