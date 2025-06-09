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
  const [selectedEquipment, setSelectedEquipment] = useState(null);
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
      setSelectedEquipment(null);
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

    if (!selectedEquipment) {
      newErrors.equipment = 'Selecione um EPI';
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

  // Adicionar EPI à função
  const handleAdd = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const payload = {
        equipmentId: selectedEquipment.id,
        mandatory: formData.mandatory,
        priority: formData.priority,
        notes: formData.notes.trim() || null
      };

      await api.post(`/functions/${functionData.id}/equipments`, payload);
      
      toast({
        title: "Sucesso",
        description: "EPI adicionado à função com sucesso",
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
          <DialogTitle>Adicionar EPI à Função</DialogTitle>
          <DialogDescription>
            Selecione um EPI para associar à função "{functionData?.name}"
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Pesquisa de EPIs */}
          <div className="grid gap-2">
            <Label>Selecionar EPI</Label>
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar EPIs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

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
                  {filteredEquipments.map((equipment) => (
                    <div
                      key={equipment.id}
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${
                        selectedEquipment?.id === equipment.id
                          ? 'bg-primary text-primary-foreground'
                          : 'hover:bg-muted'
                      }`}
                      onClick={() => setSelectedEquipment(equipment)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{equipment.description}</div>
                          <div className="text-sm opacity-75">
                            CA {equipment.ca}
                            {equipment.protectionType && ` • ${equipment.protectionType}`}
                          </div>
                        </div>
                        {selectedEquipment?.id === equipment.id && (
                          <Badge variant="secondary">Selecionado</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {errors.equipment && (
              <p className="text-sm text-destructive">{errors.equipment}</p>
            )}
          </div>

          {/* Configurações do EPI */}
          {selectedEquipment && (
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
            disabled={loading || !selectedEquipment}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Adicionando...
              </>
            ) : (
              'Adicionar EPI'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddEquipmentDialog;
