import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Download, Eye, X, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import EPIFormTemplate from './EPIFormTemplate';

/**
 * Componente de Preview da Ficha de EPI
 * Permite visualizar a ficha antes de gerar o PDF
 */
const EPIFormPreview = ({
  open,
  onOpenChange,
  employee,
  unit,
  company,
  deliveries,
  employeeEvents = [],
  fichaConfirmation = null,
  onGeneratePDF,
  isGeneratingPDF = false
}) => {
  const [showValidation, setShowValidation] = useState(false);

  // Validação básica dos dados
  const validateData = () => {
    const errors = [];
    const warnings = [];

    // Validar colaborador
    if (!employee?.name) errors.push('Nome do colaborador é obrigatório');
    if (!employee?.matricula) errors.push('Matrícula do colaborador é obrigatória');
    if (!employee?.setor) warnings.push('Setor não informado');
    if (!employee?.funcao) warnings.push('Função não informada');

    // Validar empresa
    if (!company?.name) errors.push('Nome da empresa é obrigatório');
    if (!company?.cnpj && !unit?.cnpj) warnings.push('CNPJ não informado');

    // Validar EPIs
    if (!deliveries || deliveries.length === 0) {
      warnings.push('Nenhum histórico de EPI encontrado');
    }

    return { errors, warnings, isValid: errors.length === 0 };
  };

  const validation = validateData();

  const handleGeneratePDF = () => {
    if (validation.isValid && onGeneratePDF) {
      onGeneratePDF();
    }
  };

  const handleClose = () => {
    if (!isGeneratingPDF) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Preview da Ficha de EPI
          </DialogTitle>
        </DialogHeader>

        {/* Validação */}
        <div className="space-y-2">
          {!validation.isValid && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="font-semibold mb-1">Erros encontrados:</div>
                <ul className="list-disc list-inside text-sm">
                  {validation.errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {validation.warnings.length > 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold">
                      {validation.warnings.length} aviso(s) encontrado(s)
                    </span>
                    <Button
                      variant="link"
                      size="sm"
                      className="p-0 h-auto ml-2"
                      onClick={() => setShowValidation(!showValidation)}
                    >
                      {showValidation ? 'Ocultar' : 'Ver detalhes'}
                    </Button>
                  </div>
                  {validation.isValid && (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  )}
                </div>
                {showValidation && (
                  <ul className="list-disc list-inside text-sm mt-2">
                    {validation.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                )}
              </AlertDescription>
            </Alert>
          )}

          {validation.isValid && validation.warnings.length === 0 && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                <span className="font-semibold text-green-700">
                  Ficha válida e pronta para geração!
                </span>
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Preview da Ficha */}
        <div className="flex-1 overflow-auto border rounded-lg bg-gray-50 p-4">
          <div className="bg-white rounded-lg shadow-sm">
            <EPIFormTemplate
              employee={employee}
              unit={unit}
              company={company}
              deliveries={deliveries}
              employeeEvents={employeeEvents}
              fichaConfirmation={fichaConfirmation}
              isForPDF={true}
            />
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isGeneratingPDF}
          >
            <X className="mr-2 h-4 w-4" />
            Fechar
          </Button>
          
          <Button
            onClick={handleGeneratePDF}
            disabled={!validation.isValid || isGeneratingPDF}
            className="min-w-[140px]"
          >
            <Download className="mr-2 h-4 w-4" />
            {isGeneratingPDF ? 'Gerando...' : 'Gerar PDF'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EPIFormPreview;
