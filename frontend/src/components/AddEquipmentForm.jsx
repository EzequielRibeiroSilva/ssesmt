import React, { useState, useEffect } from "react";
import { createEquipment } from "../services/equipmentService";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { X } from "lucide-react";
import api from "@/services/api";

const AddEquipmentForm = ({ isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    ca: "",
    description: "",
    protectionType: "",
    functionIds: [], // Array de IDs das funções selecionadas
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [functions, setFunctions] = useState([]);
  const [loadingFunctions, setLoadingFunctions] = useState(false);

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

  // Carregar funções disponíveis
  const loadFunctions = async () => {
    try {
      setLoadingFunctions(true);
      const response = await api.get('/functions');
      setFunctions(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar funções:', error);
      toast.error("Erro ao carregar funções");
    } finally {
      setLoadingFunctions(false);
    }
  };

  // Carregar funções quando o dialog abrir
  useEffect(() => {
    if (isOpen) {
      loadFunctions();
      // Reset form quando abrir
      setFormData({
        ca: "",
        description: "",
        protectionType: "",
        functionIds: [],
      });
      setErrors({});
    }
  }, [isOpen]);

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
      // Criar o EPI primeiro
      const newEquipment = await createEquipment({
        ca: formData.ca,
        description: formData.description,
        protectionType: formData.protectionType
      });

      console.log("EPI cadastrado com sucesso:", newEquipment);

      // Se há funções selecionadas, vincular o EPI a elas
      if (formData.functionIds.length > 0) {
        const equipmentId = newEquipment.data?.id || newEquipment.id;

        for (const functionId of formData.functionIds) {
          try {
            await api.post(`/functions/${functionId}/equipments`, {
              equipmentId: equipmentId,
              mandatory: false, // Por padrão, EPIs vinculados no cadastro são opcionais
              priority: 3,
              notes: 'Vinculado durante o cadastro do EPI'
            });
          } catch (linkError) {
            console.error(`Erro ao vincular EPI à função ${functionId}:`, linkError);
            // Não interrompe o processo se falhar o vínculo
          }
        }

        toast.success(`EPI cadastrado e vinculado a ${formData.functionIds.length} função(ões) com sucesso!`);
      } else {
        toast.success("EPI cadastrado com sucesso!");
      }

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

          {/* Funções (Opcional) */}
          <div className="space-y-2">
            <Label htmlFor="functions">Vincular às Funções (Opcional)</Label>
            <Select
              value={formData.functionIds.length > 0 ? formData.functionIds[0] : ""}
              onValueChange={(value) => {
                if (value && !formData.functionIds.includes(value)) {
                  handleSelectChange('functionIds', [...formData.functionIds, value]);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder={
                  loadingFunctions
                    ? "Carregando funções..."
                    : formData.functionIds.length > 0
                      ? `${formData.functionIds.length} função(ões) selecionada(s)`
                      : "Selecione uma ou mais funções"
                } />
              </SelectTrigger>
              <SelectContent>
                {functions.map((func) => (
                  <SelectItem key={func.id} value={func.id}>
                    {func.name} - {func.riskLevel}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Lista de funções selecionadas */}
            {formData.functionIds.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.functionIds.map((functionId) => {
                  const func = functions.find(f => f.id === functionId);
                  return func ? (
                    <div key={functionId} className="flex items-center bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm">
                      {func.name}
                      <button
                        type="button"
                        onClick={() => {
                          const newFunctionIds = formData.functionIds.filter(id => id !== functionId);
                          handleSelectChange('functionIds', newFunctionIds);
                        }}
                        className="ml-2 text-blue-600 hover:text-blue-800"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null;
                })}
              </div>
            )}

            <p className="text-xs text-gray-500">
              Selecione as funções que utilizarão este EPI. Você pode vincular posteriormente se preferir.
            </p>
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
