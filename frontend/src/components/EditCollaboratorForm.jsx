// components/EditCollaboratorForm.jsx
import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  const [sectors, setSectors] = useState([]);
  const [loadingSectors, setLoadingSectors] = useState(false);

  // Campos críticos que requerem confirmação
  const criticalFields = ['status', 'setor', 'sectorId', 'functionId'];

  // Carregar funções disponíveis (filtradas por setor se selecionado)
  const loadFunctions = async (sectorId = null) => {
    try {
      setLoadingFunctions(true);
      let response;

      if (sectorId && sectorId !== 'none') {
        // Carregar funções do setor específico
        response = await api.get(`/functions/by-sector/${sectorId}`);
      } else {
        // Carregar todas as funções
        response = await api.get('/functions');
      }

      setFunctions(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar funções:', error);
      setFunctions([]);
    } finally {
      setLoadingFunctions(false);
    }
  };

  // Carregar setores disponíveis
  const loadSectors = async () => {
    try {
      setLoadingSectors(true);
      const response = await api.get('/sectors');
      setSectors(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar setores:', error);
      setSectors([]);
    } finally {
      setLoadingSectors(false);
    }
  };

  // Carregar funções e setores quando o dialog abrir
  useEffect(() => {
    if (isOpen) {
      // SEMPRE carregar TODAS as funções primeiro para mapeamento de IDs
      loadFunctions(); // Todas as funções para getDisplayValue funcionar
      loadSectors();
    }
  }, [isOpen]);

  // Recarregar funções quando o setor mudar
  useEffect(() => {
    if (isOpen && formData.sectorId) {
      loadFunctions(formData.sectorId);
      // Limpar função selecionada quando mudar de setor (apenas se não for a função original)
      if (formData.functionId && formData.functionId !== 'none' && formData.functionId !== originalData?.functionId) {
        setFormData(prev => ({
          ...prev,
          functionId: 'none'
        }));
      }
    }
  }, [formData.sectorId, isOpen, originalData]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSelectChange = (name, value) => {
    // Tratar "none" como null para functionId e sectorId
    const processedValue = ((name === 'functionId' || name === 'sectorId') && value === 'none') ? null : value;

    setFormData({
      ...formData,
      [name]: processedValue,
    });
  };

  // Função para obter nome legível de um valor
  const getDisplayValue = (field, value) => {
    // Debug para investigar problema
    console.log(`🔍 getDisplayValue: field=${field}, value=${value}`);
    console.log(`🔍 functions disponíveis:`, functions.length, functions.map(f => ({id: f.id, name: f.name})));
    console.log(`🔍 sectors disponíveis:`, sectors.length, sectors.map(s => ({id: s.id, name: s.name})));

    // Se valor é null ou undefined, tratar adequadamente
    if (value === null || value === undefined) {
      return field === 'sectorId' ? 'Sem setor específico' :
             field === 'functionId' ? 'Sem função específica' :
             'Não definido';
    }

    switch (field) {
      case 'status':
        const statusMap = {
          'ativo': 'Ativo',
          'afastado': 'Afastado',
          'desligado': 'Desligado'
        };
        return statusMap[value] || value;

      case 'sectorId':
        if (value === 'none' || value === null) return 'Sem setor específico';

        // PRIMEIRO: Tentar usar objeto sector do originalData se disponível
        if (originalData?.sector && originalData.sector.id === value) {
          console.log(`🔍 sectorId ${value} → ${originalData.sector.name} (via originalData.sector)`);
          return originalData.sector.name;
        }

        // SEGUNDO: Buscar na lista de setores carregados
        const sector = sectors.find(s => s.id === value);
        const sectorResult = sector ? sector.name : `Setor ID: ${value}`;
        console.log(`🔍 sectorId ${value} → ${sectorResult} (via sectors array)`);
        return sectorResult;

      case 'functionId':
        if (value === 'none' || value === null) return 'Sem função específica';

        // PRIMEIRO: Tentar usar objeto function do originalData se disponível
        if (originalData?.function && originalData.function.id === value) {
          console.log(`🔍 functionId ${value} → ${originalData.function.name} (via originalData.function)`);
          return originalData.function.name;
        }

        // SEGUNDO: Buscar na lista de funções carregadas
        const func = functions.find(f => f.id === value);
        const funcResult = func ? func.name : `Função ID: ${value}`;
        console.log(`🔍 functionId ${value} → ${funcResult} (via functions array)`);
        return funcResult;

      default:
        return value;
    }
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
          previousValueDisplay: getDisplayValue(field, originalData[field]),
          newValueDisplay: getDisplayValue(field, formData[field]),
          employeeId: formData.id
        });
      }
    });

    return changes;
  };

  // Lidar com submit do formulário
  const handleSubmit = (e) => {
    e.preventDefault();

    // VALIDAÇÃO: Setor selecionado deve ter função
    if (formData.sectorId && formData.sectorId !== 'none' && (!formData.functionId || formData.functionId === 'none')) {
      toast.error("Selecione uma função para o setor escolhido");
      return;
    }

    const criticalChanges = detectCriticalChanges();

    if (criticalChanges.length > 0) {
      // Se há mudanças críticas, mostrar modal de confirmação
      setPendingChangeData(criticalChanges[0]); // Por enquanto, uma mudança por vez
      setIsConfirmationModalOpen(true);
      // FECHAR primeiro modal para evitar sobreposição de overlays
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
    // REABRIR primeiro modal quando usuário cancelar o segundo
  };

  // Controlar abertura do primeiro modal: fechar quando segundo modal estiver aberto
  const isFirstModalOpen = isOpen && !isConfirmationModalOpen;

  return (
    <>
      <Dialog open={isFirstModalOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[425px]" aria-describedby="edit-collaborator-description">
          <DialogHeader>
            <DialogTitle>Editar Colaborador</DialogTitle>
            <DialogDescription id="edit-collaborator-description">
              Edite as informações do colaborador. Mudanças críticas como status, setor ou função serão registradas no histórico.
            </DialogDescription>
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
            <Label htmlFor="sectorId">Setor</Label>
            {loadingSectors ? (
              <div className="flex items-center space-x-2 py-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm text-muted-foreground">Carregando setores...</span>
              </div>
            ) : (
              <Select
                value={formData.sectorId || "none"}
                onValueChange={(value) => handleSelectChange("sectorId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o setor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem setor específico</SelectItem>
                  {sectors.map((sector) => (
                    <SelectItem key={sector.id} value={sector.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{sector.name}</span>
                        {sector.description && (
                          <span className="text-xs text-muted-foreground ml-2">
                            {sector.description}
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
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
                disabled={!formData.sectorId || formData.sectorId === 'none'}
              >
                <SelectTrigger>
                  <SelectValue placeholder={
                    !formData.sectorId || formData.sectorId === 'none'
                      ? "Selecione um setor primeiro"
                      : functions.length === 0
                        ? "Nenhuma função encontrada para este setor"
                        : "Selecione a função"
                  } />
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
            {(!formData.sectorId || formData.sectorId === 'none') && (
              <p className="text-xs text-muted-foreground">
                💡 Selecione um setor para ver apenas as funções relacionadas
              </p>
            )}
            {formData.sectorId && formData.sectorId !== 'none' && functions.length === 0 && !loadingFunctions && (
              <p className="text-xs text-yellow-600">
                ⚠️ Este setor não possui funções cadastradas
              </p>
            )}
          </div>

          {/* Campo de WhatsApp */}
          <div className="space-y-2">
            <Label htmlFor="phone">WhatsApp *</Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              value={formData.phone || ""}
              onChange={handleInputChange}
              placeholder="(11) 9 9999-9999"
              required
            />
            <p className="text-xs text-muted-foreground">
              Número de WhatsApp do colaborador para confirmações de EPI e treinamentos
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