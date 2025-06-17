import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import api from '@/services/api';

const AddEquipmentDialog = ({ open, onOpenChange, functionData, onAdded }) => {
  const [availableEquipments, setAvailableEquipments] = useState([]);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEquipments, setSelectedEquipments] = useState([]); // Mudança: array para múltiplos EPIs
  const [formData, setFormData] = useState({
    mandatory: true,
    priority: 1,
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [loadingEquipments, setLoadingEquipments] = useState(false);
  const [errors, setErrors] = useState({});
  const { toast } = useToast();

  // Carregar EPIs disponíveis
  const loadAvailableEquipments = async () => {
    if (!functionData?.id) return;

    try {
      setLoadingEquipments(true);
      const response = await api.get(`/functions/${functionData.id}/available-equipments`);
      const equipments = response.data.data?.availableEquipments || [];
      setAvailableEquipments(equipments);
      setFilteredEquipments(equipments);
    } catch (error) {
      console.error('Erro ao carregar EPIs disponíveis:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os EPIs disponíveis",
        variant: "destructive",
      });
    } finally {
      setLoadingEquipments(false);
    }
  };

  // Filtrar EPIs baseado na pesquisa
  useEffect(() => {
    if (!searchTerm) {
      setFilteredEquipments(availableEquipments);
    } else {
      const filtered = availableEquipments.filter(equipment =>
        equipment.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        equipment.ca.toLowerCase().includes(searchTerm.toLowerCase()) ||
        equipment.protectionType?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredEquipments(filtered);
    }
  }, [searchTerm, availableEquipments]);

  // Resetar form quando dialog abre
  useEffect(() => {
    if (open) {
      setSelectedEquipments([]); // Mudança: resetar array de EPIs selecionados
      setFormData({
        mandatory: true,
        priority: 1,
        notes: ''
      });
      setSearchTerm('');
      setErrors({});
      loadAvailableEquipments();
    }
  }, [open, functionData]);

  // Validar formulário
  const validateForm = () => {
    const newErrors = {};

    if (selectedEquipments.length === 0) {
      newErrors.equipment = 'Selecione pelo menos um EPI';
    }

    if (formData.priority < 1 || formData.priority > 5) {
      newErrors.priority = 'Prioridade deve estar entre 1 e 5';
    }

    if (formData.notes && formData.notes.length > 500) {
      newErrors.notes = 'Observações devem ter no máximo 500 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Adicionar EPIs à função
  const handleAdd = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const payload = {
        equipmentIds: selectedEquipments.map(eq => eq.id), // Mudança: enviar array de IDs
        mandatory: formData.mandatory,
        priority: formData.priority,
        notes: formData.notes.trim() || null
      };

      const response = await api.post(`/functions/${functionData.id}/equipments`, payload);

      const { created, skipped, total } = response.data.data || {};
      const createdCount = created?.length || 0;

      let message = '';
      if (createdCount === total) {
        message = `${createdCount} EPI(s) vinculado(s) à função com sucesso`;
      } else if (createdCount > 0 && skipped > 0) {
        message = `${createdCount} EPI(s) vinculado(s) com sucesso. ${skipped} já estavam vinculados`;
      } else {
        message = response.data.message || "EPIs processados com sucesso";
      }

      toast({
        title: "Sucesso",
        description: message,
      });

      onAdded();
    } catch (error) {
      console.error('Erro ao adicionar EPI:', error);
      
      if (error.response?.data?.errors) {
        const backendErrors = {};
        error.response.data.errors.forEach(err => {
          const field = err.path || err.param;
          if (field) {
            backendErrors[field] = err.msg;
          }
        });
        setErrors(backendErrors);
      } else {
        toast({
          title: "Erro",
          description: error.response?.data?.message || "Não foi possível adicionar o EPI",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // Função para alternar seleção de EPI
  const toggleEquipmentSelection = (equipment) => {
    setSelectedEquipments(prev => {
      const isSelected = prev.some(eq => eq.id === equipment.id);

      if (isSelected) {
        // Remover da seleção
        return prev.filter(eq => eq.id !== equipment.id);
      } else {
        // Adicionar à seleção
        return [...prev, equipment];
      }
    });

    // Limpar erro de seleção se houver
    if (errors.equipment) {
      setErrors(prev => ({
        ...prev,
        equipment: undefined
      }));
    }
  };

  // Função para selecionar todos os EPIs visíveis
  const selectAllVisible = () => {
    const newSelections = filteredEquipments.filter(eq =>
      !selectedEquipments.some(selected => selected.id === eq.id)
    );

    setSelectedEquipments(prev => [...prev, ...newSelections]);

    if (errors.equipment) {
      setErrors(prev => ({
        ...prev,
        equipment: undefined
      }));
    }
  };

  // Função para limpar todas as seleções
  const clearAllSelections = () => {
    setSelectedEquipments([]);
  };

  // Atualizar campo do formulário
  const updateField = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar EPIs à Função</DialogTitle>
          <DialogDescription>
            Selecione um ou mais EPIs para associar à função "{functionData?.name}"
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Pesquisa de EPIs */}
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>Selecionar EPIs</Label>
              {selectedEquipments.length > 0 && (
                <span className="text-sm text-muted-foreground">
                  {selectedEquipments.length} EPI(s) selecionado(s)
                </span>
              )}
            </div>
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar EPIs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            {errors.equipment && (
              <p className="text-sm text-destructive">{errors.equipment}</p>
            )}
          </div>

          {/* Controles de seleção */}
          {filteredEquipments.length > 0 && (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={selectAllVisible}
                disabled={filteredEquipments.every(eq =>
                  selectedEquipments.some(selected => selected.id === eq.id)
                )}
              >
                Selecionar Todos Visíveis
              </Button>
              {selectedEquipments.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearAllSelections}
                >
                  Limpar Seleção
                </Button>
              )}
            </div>
          )}

          {/* Lista de EPIs */}
          <div className="grid gap-2">
            <div className="border rounded-lg max-h-48 overflow-y-auto">
              {loadingEquipments ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                </div>
              ) : filteredEquipments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {searchTerm ? 'Nenhum EPI encontrado' : 'Todos os EPIs já estão associados a esta função'}
                </div>
              ) : (
                <div className="p-2 space-y-1">
                  {filteredEquipments.map((equipment) => {
                    const isSelected = selectedEquipments.some(eq => eq.id === equipment.id);

                    return (
                      <div
                        key={equipment.id}
                        className={`p-3 rounded-lg cursor-pointer transition-colors border-2 ${
                          isSelected
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'hover:bg-muted border-transparent'
                        }`}
                        onClick={() => toggleEquipmentSelection(equipment)}
                      >
                        <div className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                            isSelected
                              ? 'bg-primary-foreground border-primary-foreground'
                              : 'border-muted-foreground'
                          }`}>
                            {isSelected && (
                              <div className="w-2 h-2 bg-primary rounded-sm"></div>
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium">{equipment.description}</div>
                            <div className="text-sm opacity-75">
                              CA {equipment.ca}
                              {equipment.protectionType && ` • ${equipment.protectionType}`}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Configurações dos EPIs */}
          {selectedEquipments.length > 0 && (
            <>
              {/* Obrigatório */}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="mandatory"
                  checked={formData.mandatory}
                  onCheckedChange={(checked) => updateField('mandatory', checked)}
                />
                <Label htmlFor="mandatory">EPI obrigatório para esta função</Label>
              </div>

              {/* Prioridade */}
              <div className="grid gap-2">
                <Label htmlFor="priority">Prioridade</Label>
                <Select
                  value={formData.priority.toString()}
                  onValueChange={(value) => updateField('priority', parseInt(value))}
                >
                  <SelectTrigger className={errors.priority ? 'border-destructive' : ''}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 - Muito Alta</SelectItem>
                    <SelectItem value="2">2 - Alta</SelectItem>
                    <SelectItem value="3">3 - Média</SelectItem>
                    <SelectItem value="4">4 - Baixa</SelectItem>
                    <SelectItem value="5">5 - Muito Baixa</SelectItem>
                  </SelectContent>
                </Select>
                {errors.priority && (
                  <p className="text-sm text-destructive">{errors.priority}</p>
                )}
              </div>

              {/* Observações */}
              <div className="grid gap-2">
                <Label htmlFor="notes">Observações</Label>
                <Textarea
                  id="notes"
                  placeholder="Observações específicas sobre o uso deste EPI nesta função..."
                  value={formData.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  className={errors.notes ? 'border-destructive' : ''}
                  rows={3}
                />
                {errors.notes && (
                  <p className="text-sm text-destructive">{errors.notes}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formData.notes.length}/500 caracteres
                </p>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleAdd}
            disabled={loading || selectedEquipments.length === 0}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Adicionando...
              </>
            ) : (
              `Adicionar ${selectedEquipments.length} EPI(s)`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddEquipmentDialog;
