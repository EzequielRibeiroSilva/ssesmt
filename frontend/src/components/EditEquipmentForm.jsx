import React, { useState, useEffect } from "react";
import { updateEquipment } from "../services/equipmentService";
import { toast } from "sonner";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EditEquipmentForm = ({ isOpen, onClose, onSave, formData, setFormData }) => {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Opções de tipos de proteção
  const protectionTypes = [
    "Proteção da cabeça",
    "Proteção auditiva",
    "Proteção ocular e facial",
    "Proteção respiratória",
    "Proteção das mãos e braços",
    "Proteção dos pés e pernas",
    "Proteção do tronco",
    "Proteção do corpo inteiro",
    "Proteção contra quedas",
    "Outros"
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    updateField(name, value);
  };

  const updateField = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Limpa erro do campo quando usuário digita
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ""
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.ca?.trim()) {
      newErrors.ca = "C.A. é obrigatório";
    }

    if (!formData.description?.trim()) {
      newErrors.description = "Descrição do EPI é obrigatória";
    }

    if (!formData.protectionType?.trim()) {
      newErrors.protectionType = "Tipo de Proteção é obrigatório";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const updatedEquipment = await updateEquipment(formData.id, {
        ca: formData.ca,
        description: formData.description,
        protectionType: formData.protectionType,
      });
      console.log("EPI atualizado com sucesso:", updatedEquipment);
      toast.success("EPI atualizado com sucesso!");
      onSave(updatedEquipment);
    } catch (error) {
      console.error("Erro ao atualizar EPI:", error);
      toast.error("Erro ao atualizar EPI. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Editar EPI</DialogTitle>
          <DialogDescription>
            Atualize as informações do equipamento de proteção individual
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 py-4">
            {/* C.A. */}
            <div className="grid gap-2">
              <Label htmlFor="ca">
                C.A. (Certificado de Aprovação) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ca"
                name="ca"
                value={formData.ca || ""}
                onChange={handleChange}
                className={errors.ca ? 'border-destructive' : ''}
                placeholder="Ex: 12345"
              />
              {errors.ca && (
                <p className="text-sm text-destructive">{errors.ca}</p>
              )}
            </div>

            {/* Descrição */}
            <div className="grid gap-2">
              <Label htmlFor="description">
                Descrição do EPI <span className="text-destructive">*</span>
              </Label>
              <Input
                id="description"
                name="description"
                value={formData.description || ""}
                onChange={handleChange}
                className={errors.description ? 'border-destructive' : ''}
                placeholder="Ex: Capacete de Segurança Branco"
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description}</p>
              )}
            </div>

            {/* Tipo de Proteção */}
            <div className="grid gap-2">
              <Label htmlFor="protectionType">
                Tipo de Proteção <span className="text-destructive">*</span>
              </Label>
              <Select
                value={formData.protectionType || ""}
                onValueChange={(value) => updateField('protectionType', value)}
              >
                <SelectTrigger className={errors.protectionType ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Selecione o tipo de proteção" />
                </SelectTrigger>
                <SelectContent>
                  {protectionTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.protectionType && (
                <p className="text-sm text-destructive">{errors.protectionType}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Salvando...
                </>
              ) : (
                "Salvar Alterações"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditEquipmentForm;
