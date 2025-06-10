// components/EditCollaboratorForm.jsx
import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import EmployeeChangeConfirmationModal from "./EmployeeChangeConfirmationModal";
import employeeEventService from "../services/employeeEvent.service";
import { toast } from "sonner";
import api from "@/services/api";

const EditCollaboratorForm = ({
  isOpen,
  onClose,
  onSave,
  formData,
  setFormData,
  originalData, // Dados originais para comparação
}) => {
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
  const [pendingChangeData, setPendingChangeData] = useState(null);
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [functions, setFunctions] = useState([]);
  const [loadingFunctions, setLoadingFunctions] = useState(false);

  // Campos críticos que requerem confirmação
  const criticalFields = ['status', 'setor', 'functionId'];

  // Carregar funções disponíveis
  const loadFunctions = async () => {
    try {
      setLoadingFunctions(true);
      const response = await api.get('/functions');
      setFunctions(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar funções:', error);
      setFunctions([]);
    } finally {
      setLoadingFunctions(false);
    }
  };

  // Carregar funções quando o dialog abrir
  useEffect(() => {
    if (isOpen) {
      loadFunctions();
    }
  }, [isOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSelectChange = (name, value) => {
    // Tratar "none" como null para functionId
    const processedValue = (name === 'functionId' && value === 'none') ? null : value;

    setFormData({
      ...formData,
      [name]: processedValue,
    });
  };

  // Detectar mudanças críticas
  const detectCriticalChanges = () => {
    if (!originalData) return [];

    const changes = [];

    criticalFields.forEach(field => {
      if (formData[field] !== originalData[field]) {
        let eventType;
        switch (field) {
          case 'status':
            eventType = 'status_change';
            break;
          case 'setor':
            eventType = 'sector_change';
            break;
          case 'functionId':
            eventType = 'function_change';
            break;
          default:
            return;
        }

        changes.push({
          eventType,
          previousValue: originalData[field],
          newValue: formData[field],
          employeeId: formData.id
        });
      }
    });

    return changes;
  };

  // Lidar com submit do formulário
  const handleSubmit = (e) => {
    e.preventDefault();

    const criticalChanges = detectCriticalChanges();

    if (criticalChanges.length > 0) {
      // Se há mudanças críticas, mostrar modal de confirmação
      setPendingChangeData(criticalChanges[0]); // Por enquanto, uma mudança por vez
      setIsConfirmationModalOpen(true);
    } else {
      // Se não há mudanças críticas, salvar diretamente
      onSave(e);
    }
  };

  // Confirmar mudança crítica
  const handleConfirmChange = async (changeDataWithReason) => {
    try {
      setIsCreatingEvent(true);

      // Criar evento no backend
      await employeeEventService.createEvent(changeDataWithReason);

      // Fechar modal de confirmação
      setIsConfirmationModalOpen(false);
      setPendingChangeData(null);

      // Salvar as mudanças do colaborador
      const fakeEvent = { preventDefault: () => {} };
      await onSave(fakeEvent);

      toast.success("Mudança registrada com sucesso!");

      // Fechar o modal de edição para forçar atualização da página pai
      onClose();
    } catch (error) {
      console.error("Erro ao registrar mudança:", error);
      toast.error("Erro ao registrar mudança. Tente novamente.");
    } finally {
      setIsCreatingEvent(false);
    }
  };

  // Cancelar mudança crítica
  const handleCancelChange = () => {
    setIsConfirmationModalOpen(false);
    setPendingChangeData(null);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Editar Colaborador</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
          {/* Campo de Status */}
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select value={formData.status} onValueChange={(value) => handleSelectChange('status', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ativo">Ativo</SelectItem>
                <SelectItem value="afastado">Afastado</SelectItem>
                <SelectItem value="desligado">Desligado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Campo de Setor */}
          <div className="space-y-2">
            <Label htmlFor="setor">Setor</Label>
            <Input
              id="setor"
              name="setor"
              value={formData.setor}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* Campo de Função (Select) */}
          <div className="space-y-2">
            <Label htmlFor="functionId">Função</Label>
            {loadingFunctions ? (
              <div className="flex items-center space-x-2 py-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm text-muted-foreground">Carregando funções...</span>
              </div>
            ) : (
              <Select
                value={formData.functionId || "none"}
                onValueChange={(value) => handleSelectChange("functionId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a função" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem função específica</SelectItem>
                  {functions.map((func) => (
                    <SelectItem key={func.id} value={func.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{func.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          {func.riskLevel} risco
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Campo de Email Pessoal */}
          <div className="space-y-2">
            <Label htmlFor="email">Email Pessoal</Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={formData.email || ""}
              onChange={handleInputChange}
              placeholder="funcionario@email.com"
            />
            <p className="text-xs text-muted-foreground">
              Email pessoal do colaborador para confirmações de EPI e treinamentos
            </p>
          </div>



            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Fechar
              </Button>
              <Button type="submit">
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmação de Mudanças */}
      <EmployeeChangeConfirmationModal
        isOpen={isConfirmationModalOpen}
        onClose={handleCancelChange}
        onConfirm={handleConfirmChange}
        changeData={pendingChangeData}
        isLoading={isCreatingEvent}
      />
    </>
  );
};

EditCollaboratorForm.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired,
  originalData: PropTypes.object, // Dados originais para comparação
};

export default EditCollaboratorForm;