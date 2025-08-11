import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileText, Download, Loader2 } from 'lucide-react';
import api from '@/services/api';

const IframePDFViewer = ({ isOpen, onClose, training, employee }) => {
  const [pdfBlob, setPdfBlob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const certificateUrl = training?.id
    ? `/training-deliveries/${training.id}/preview`
    : null;

  // Carregar PDF com autenticação
  useEffect(() => {
    if (isOpen && certificateUrl) {
      console.log('🔍 [IFRAME PDF] Iniciando requisição para:', certificateUrl);
      setLoading(true);
      setError(null);

      // Usar api do axios que tem interceptors de autenticação
      api.get(certificateUrl, {
        responseType: 'blob' // Importante para receber blob
      })
      .then(response => {
        console.log('🔍 [IFRAME PDF] Response status:', response.status);
        console.log('🔍 [IFRAME PDF] Response headers:', response.headers['content-type']);

        const blob = response.data;
        console.log('✅ [IFRAME PDF] Blob recebido:', blob.size, 'bytes, tipo:', blob.type);

        // Verificar se é realmente um PDF
        if (blob.type && !blob.type.includes('application/pdf')) {
          throw new Error(`Servidor retornou ${blob.type} em vez de PDF.`);
        }

        const url = URL.createObjectURL(blob);
        setPdfBlob(url);
        setLoading(false);
      })
      .catch(error => {
        console.error('🚨 [IFRAME PDF] Erro ao carregar PDF:', error);
        setError('Erro ao carregar certificado: ' + (error.response?.data?.message || error.message));
        setLoading(false);
      });
    }

    // Cleanup
    return () => {
      if (pdfBlob) {
        URL.revokeObjectURL(pdfBlob);
      }
    };
  }, [isOpen, certificateUrl]);

  const handleDownload = () => {
    if (pdfBlob) {
      const link = document.createElement('a');
      link.href = pdfBlob;
      link.download = `certificado_${employee?.name || 'documento'}.pdf`;
      link.click();
    }
  };

  const handleTestUrl = () => {
    if (certificateUrl) {
      const fullUrl = `http://localhost:5002/api${certificateUrl}`;
      console.log('🔍 [IFRAME PDF] Testando URL diretamente:', fullUrl);
      window.open(fullUrl, '_blank');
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
              <div className="mt-4 space-x-2">
                <Button variant="outline" onClick={handleTestUrl}>
                  Testar URL Diretamente
                </Button>
              </div>
            </div>
          )}

          {/* PDF via iframe com blob autenticado */}
          {!loading && !error && pdfBlob && (
            <div className="flex justify-center bg-muted/20 p-4 rounded-lg">
              <iframe
                src={pdfBlob}
                width="100%"
                height="500px"
                style={{ border: 'none' }}
                title="Certificado PDF"
              />
            </div>
          )}

          {/* Download Button */}
          <div className="flex justify-end">
            <Button onClick={handleDownload} disabled={!pdfBlob}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default IframePDFViewer;
