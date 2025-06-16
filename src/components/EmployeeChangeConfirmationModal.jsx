import { useState } from 'react';
import PropTypes from 'prop-types';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";

const EmployeeChangeConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  changeData,
  isLoading = false
}) => {
  const [reason, setReason] = useState('');
  const [selectedReason, setSelectedReason] = useState('');

  // Mapear tipos de mudança para textos em português
  const changeTypeLabels = {
    function_change: 'Mudança de Função',
    sector_change: 'Mudança de Setor', 
    status_change: 'Mudança de Status',
    unit_transfer: 'Transferência de Unidade'
  };

  // Sugestões de motivos por tipo de mudança
  const reasonSuggestions = {
    function_change: [
      'Promoção',
      'Transferência interna',
      'Reestruturação organizacional',
      'Desenvolvimento profissional',
      'Necessidade operacional'
    ],
    sector_change: [
      'Reestruturação organizacional',
      'Transferência interna',
      'Necessidade operacional',
      'Desenvolvimento profissional',
      'Otimização de recursos'
    ],
    status_change: [
      'Afastamento médico',
      'Licença maternidade/paternidade',
      'Desligamento voluntário',
      'Desligamento por justa causa',
      'Retorno de afastamento',
      'Aposentadoria'
    ],
    unit_transfer: [
      'Transferência solicitada pelo colaborador',
      'Necessidade operacional',
      'Reestruturação organizacional',
      'Abertura de nova unidade',
      'Otimização de recursos'
    ]
  };

  const handleReasonSelect = (value) => {
    setSelectedReason(value);
    if (value === 'outros') {
      setReason('');
    } else {
      setReason(value);
    }
  };

  const handleConfirm = () => {
    if (!reason.trim()) {
      return;
    }

    onConfirm({
      ...changeData,
      reason: reason.trim()
    });
  };

  const handleClose = () => {
    setReason('');
    setSelectedReason('');
    onClose();
  };

  if (!changeData) return null;

  const suggestions = reasonSuggestions[changeData.eventType] || [];

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogPortal>
        <DialogOverlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogContent className="sm:max-w-[500px]" aria-describedby="employee-change-description">
        <DialogHeader>
          <DialogTitle>Confirmar Mudança no Colaborador</DialogTitle>
          <DialogDescription id="employee-change-description">
            Esta mudança será registrada no histórico do colaborador. Informe o motivo da alteração.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Alerta sobre a mudança */}
          <Alert>
            <AlertDescription>
              Esta mudança será registrada permanentemente no histórico do colaborador. 
              O registro é imutável e será usado para auditoria e compliance.
            </AlertDescription>
          </Alert>

          {/* Detalhes da mudança */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Tipo de Mudança:</Label>
            <div className="p-2 bg-muted rounded-md">
              {changeTypeLabels[changeData.eventType]}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Valor Anterior:</Label>
              <div className="p-2 bg-muted rounded-md text-sm">
                {changeData.previousValue}
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Novo Valor:</Label>
              <div className="p-2 bg-muted rounded-md text-sm">
                {changeData.newValue}
              </div>
            </div>
          </div>

          {/* Seleção de motivo */}
          <div className="space-y-2">
            <Label htmlFor="reason-select">Motivo da Mudança *</Label>
            <Select value={selectedReason} onValueChange={handleReasonSelect}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o motivo" />
              </SelectTrigger>
              <SelectContent>
                {suggestions.map((suggestion) => (
                  <SelectItem key={suggestion} value={suggestion}>
                    {suggestion}
                  </SelectItem>
                ))}
                <SelectItem value="outros">Outros (especificar)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Campo de texto para motivo */}
          {(selectedReason === 'outros' || selectedReason === '') && (
            <div className="space-y-2">
              <Label htmlFor="reason-text">
                {selectedReason === 'outros' ? 'Especifique o motivo *' : 'Ou digite o motivo *'}
              </Label>
              <Textarea
                id="reason-text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Digite o motivo da mudança..."
                className="min-h-[80px]"
                required
              />
            </div>
          )}

          {selectedReason && selectedReason !== 'outros' && (
            <div className="space-y-2">
              <Label htmlFor="reason-display">Motivo Selecionado:</Label>
              <div className="p-2 bg-muted rounded-md text-sm">
                {reason}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={handleClose}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={!reason.trim() || isLoading}
            className="bg-primary hover:bg-primary/90"
          >
            {isLoading ? 'Registrando...' : 'Confirmar e Registrar'}
          </Button>
        </DialogFooter>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
};

EmployeeChangeConfirmationModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  changeData: PropTypes.shape({
    eventType: PropTypes.string.isRequired,
    previousValue: PropTypes.string.isRequired,
    newValue: PropTypes.string.isRequired,
    employeeId: PropTypes.string.isRequired
  }),
  isLoading: PropTypes.bool
};

export default EmployeeChangeConfirmationModal;
