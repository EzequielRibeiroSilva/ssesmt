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
import { useToast } from '@/hooks/use-toast';
import api from '@/services/api';

const EditEquipmentConfigDialog = ({ open, onOpenChange, functionData, equipmentData, onUpdated }) => {
  const [formData, setFormData] = useState({
    mandatory: true,
    priority: 1,
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { toast } = useToast();

  // Resetar form quando dialog abre
  useEffect(() => {
    if (open && equipmentData) {
      setFormData({
        mandatory: equipmentData.mandatory || false,
        priority: equipmentData.priority || 1,
        notes: equipmentData.notes || ''
      });
      setErrors({});
    }
  }, [open, equipmentData]);

  // Validar formulário
  const validateForm = () => {
    const newErrors = {};

    if (formData.priority < 1 || formData.priority > 5) {
      newErrors.priority = 'Prioridade deve estar entre 1 e 5';
    }

    if (formData.notes && formData.notes.length > 500) {
      newErrors.notes = 'Observações devem ter no máximo 500 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Atualizar configuração
  const handleUpdate = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const payload = {
        mandatory: formData.mandatory,
        priority: formData.priority,
        notes: formData.notes.trim() || null
      };

      await api.put(
        `/functions/${functionData.id}/equipments/${equipmentData.equipment.id}`,
        payload
      );
      
      toast({
        title: "Sucesso",
        description: "Configuração do EPI atualizada com sucesso",
      });

      onUpdated();
    } catch (error) {
      console.error('Erro ao atualizar configuração:', error);
      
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
          description: error.response?.data?.message || "Não foi possível atualizar a configuração",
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

  if (!equipmentData) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Editar Configuração do EPI</DialogTitle>
          <DialogDescription>
            Atualize as configurações do EPI "{equipmentData.equipment?.description}" na função "{functionData?.name}"
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Informações do EPI */}
          <div className="p-4 border rounded-lg bg-muted/50">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium">{equipmentData.equipment?.description}</h4>
              <Badge variant="outline">CA {equipmentData.equipment?.ca}</Badge>
            </div>
            {equipmentData.equipment?.protectionType && (
              <p className="text-sm text-muted-foreground">
                {equipmentData.equipment.protectionType}
              </p>
            )}
          </div>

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
            <p className="text-xs text-muted-foreground">
              A prioridade determina a ordem de exibição dos EPIs
            </p>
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
            onClick={handleUpdate}
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Atualizando...
              </>
            ) : (
              'Atualizar'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditEquipmentConfigDialog;
