import React, { useState } from "react";
import { createEquipment } from "../services/equipmentService";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { X } from "lucide-react";

const AddEquipmentForm = ({ isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    ca: "",
    description: "",
    protectionType: "",
  });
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
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Limpa erro do campo quando usuário digita
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const handleSelectChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Limpa erro do campo quando usuário seleciona
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.ca.trim()) {
      newErrors.ca = "C.A. é obrigatório";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Descrição do EPI é obrigatória";
    }

    if (!formData.protectionType.trim()) {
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
      const newEquipment = await createEquipment(formData);
      console.log("EPI cadastrado com sucesso:", newEquipment);
      toast.success("EPI cadastrado com sucesso!");
      onSave(newEquipment);
    } catch (error) {
      console.error("Erro ao cadastrar EPI:", error);

      // Tratamento de erro mais específico
      if (error.response?.status === 400) {
        const message = error.response.data?.message || "Dados inválidos";
        toast.error(`Erro: ${message}`);
      } else if (error.response?.status === 401) {
        toast.error("Erro: Você não tem permissão para cadastrar EPIs");
      } else {
        toast.error("Erro ao cadastrar EPI. Verifique sua conexão e tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Cadastrar Novo EPI</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* C.A. */}
          <div className="space-y-2">
            <Label htmlFor="ca">C.A. (Certificado de Aprovação) *</Label>
            <Input
              id="ca"
              name="ca"
              value={formData.ca}
              onChange={handleChange}
              placeholder="Ex: 12345"
              className={errors.ca ? 'border-red-500' : ''}
            />
            {errors.ca && <p className="text-red-500 text-xs mt-1">{errors.ca}</p>}
          </div>

          {/* Descrição */}
          <div className="space-y-2">
            <Label htmlFor="description">Descrição do EPI *</Label>
            <Input
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Ex: Capacete de Segurança Branco"
              className={errors.description ? 'border-red-500' : ''}
            />
            {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
          </div>

          {/* Tipo de Proteção */}
          <div className="space-y-2">
            <Label htmlFor="protectionType">Tipo de Proteção *</Label>
            <Select
              value={formData.protectionType}
              onValueChange={(value) => handleSelectChange('protectionType', value)}
            >
              <SelectTrigger className={errors.protectionType ? 'border-red-500' : ''}>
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
            {errors.protectionType && <p className="text-red-500 text-xs mt-1">{errors.protectionType}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Cadastrando..." : "Cadastrar EPI"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddEquipmentForm;
