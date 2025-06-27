import React, { useState, useEffect } from "react";
import { createEquipment } from "../services/equipmentService";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { X, Search, CheckCircle, AlertTriangle, Clock, Loader2 } from "lucide-react";
import api from "@/services/api";
import caepiService from "@/services/caepi.service";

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

  // Estados para busca manual do CAEPI
  const [caSearching, setCaSearching] = useState(false);
  const [caValidation, setCaValidation] = useState(null);
  const [originalDescription, setOriginalDescription] = useState("");
  const [isDescriptionFromCaepi, setIsDescriptionFromCaepi] = useState(false);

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

  // Buscar dados do CAEPI por C.A.
  const searchCaepiData = async (caNumber) => {
    if (!caNumber || caNumber.length < 3) {
      setCaValidation(null);
      return;
    }

    setCaSearching(true);
    try {
      const response = await caepiService.searchCertificate(caNumber);

      if (response.success && response.data.certificate) {
        const certificate = response.data.certificate;
        const validation = response.data.validation;

        setCaValidation({
          found: true,
          valid: validation.valid,
          status: validation.status,
          message: validation.message,
          certificate: certificate
        });

        // Auto-preencher descrição se não foi editada manualmente
        if (!originalDescription || isDescriptionFromCaepi) {
          const description = certificate.descricao || "";
          // Limitar a descrição às primeiras 5 palavras
          const words = description.trim().split(/\s+/);
          const shortDescription = words.length > 5
            ? words.slice(0, 5).join(' ')
            : description;

          setFormData(prev => ({
            ...prev,
            description: shortDescription
          }));
          setIsDescriptionFromCaepi(true);
        }
      } else {
        setCaValidation({
          found: false,
          valid: false,
          status: 'NOT_FOUND',
          message: 'C.A. não encontrado na base oficial do Ministério do Trabalho',
          certificate: null
        });
      }
    } catch (error) {
      console.error('Erro ao buscar dados do CAEPI:', error);
      setCaValidation({
        found: false,
        valid: false,
        status: 'ERROR',
        message: 'Erro ao consultar base de dados oficial',
        certificate: null
      });
    } finally {
      setCaSearching(false);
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
      setCaValidation(null);
      setCaSearching(false);
      setOriginalDescription("");
      setIsDescriptionFromCaepi(false);
    }
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Tratamento especial para o campo C.A.
    if (name === 'ca') {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));

      // Limpar validação anterior quando usuário digita
      setCaValidation(null);
    }
    // Tratamento especial para o campo descrição
    else if (name === 'description') {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));

      // Marcar que a descrição foi editada manualmente
      if (!originalDescription) {
        setOriginalDescription(value);
      }
      setIsDescriptionFromCaepi(false);
    }
    // Outros campos
    else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    // Limpa erro do campo quando usuário digita
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  // Função para buscar dados do CAEPI manualmente
  const handleSearchCaepi = () => {
    const caNumber = formData.ca.trim();

    if (!caNumber) {
      toast.error("Digite um número de C.A. para buscar");
      return;
    }

    if (caNumber.length < 3) {
      toast.error("C.A. deve ter pelo menos 3 caracteres");
      return;
    }

    searchCaepiData(caNumber);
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

  // Renderizar status de validação do C.A.
  const renderCaValidationStatus = () => {
    if (caSearching) {
      return (
        <div className="flex items-center space-x-2 mt-2">
          <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
          <span className="text-sm text-blue-600">Consultando base oficial...</span>
        </div>
      );
    }

    if (!caValidation) return null;

    const getStatusConfig = () => {
      switch (caValidation.status) {
        case 'VALID':
          return {
            icon: CheckCircle,
            color: 'text-green-600',
            bgColor: 'bg-green-50',
            borderColor: 'border-green-200',
            badgeVariant: 'default'
          };
        case 'EXPIRED':
          return {
            icon: Clock,
            color: 'text-orange-600',
            bgColor: 'bg-orange-50',
            borderColor: 'border-orange-200',
            badgeVariant: 'secondary'
          };
        case 'INACTIVE':
        case 'NOT_FOUND':
        case 'ERROR':
          return {
            icon: AlertTriangle,
            color: 'text-red-600',
            bgColor: 'bg-red-50',
            borderColor: 'border-red-200',
            badgeVariant: 'destructive'
          };
        default:
          return {
            icon: AlertTriangle,
            color: 'text-gray-600',
            bgColor: 'bg-gray-50',
            borderColor: 'border-gray-200',
            badgeVariant: 'secondary'
          };
      }
    };

    const config = getStatusConfig();
    const Icon = config.icon;

    return (
      <Alert className={`mt-2 ${config.bgColor} ${config.borderColor}`}>
        <Icon className={`h-4 w-4 ${config.color}`} />
        <AlertDescription className="flex items-center justify-between">
          <span className={config.color}>{caValidation.message}</span>
          {caValidation.certificate && (
            <Badge variant={config.badgeVariant} className="ml-2">
              {caValidation.valid ? 'Válido' : 'Atenção'}
            </Badge>
          )}
        </AlertDescription>
      </Alert>
    );
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.ca.trim()) {
      newErrors.ca = "C.A. é obrigatório";
    } else if (caValidation && !caValidation.found) {
      newErrors.ca = "C.A. não encontrado na base oficial do Ministério do Trabalho";
    } else if (caValidation && caValidation.found && !caValidation.valid) {
      // Permitir cadastro mesmo com C.A. vencido/inativo, mas mostrar aviso
      console.warn("C.A. com status:", caValidation.status, "-", caValidation.message);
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

    // Mostrar aviso se C.A. estiver vencido/inativo mas permitir cadastro
    if (caValidation && caValidation.found && !caValidation.valid) {
      const shouldContinue = window.confirm(
        `⚠️ ATENÇÃO: ${caValidation.message}\n\n` +
        `Deseja continuar com o cadastro mesmo assim?\n\n` +
        `Recomendamos verificar a situação do certificado junto ao fabricante.`
      );

      if (!shouldContinue) {
        return;
      }
    }

    setLoading(true);
    try {
      // Criar o EPI primeiro
      const newEquipment = await createEquipment({
        ca: formData.ca,
        description: formData.description,
        protectionType: formData.protectionType
      });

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

        const baseMessage = `EPI cadastrado e vinculado a ${formData.functionIds.length} função(ões) com sucesso!`;
        const statusMessage = caValidation && caValidation.valid
          ? " ✅ C.A. validado oficialmente."
          : caValidation && !caValidation.valid
            ? " ⚠️ Verifique status do C.A."
            : "";
        toast.success(baseMessage + statusMessage);
      } else {
        const baseMessage = "EPI cadastrado com sucesso!";
        const statusMessage = caValidation && caValidation.valid
          ? " ✅ C.A. validado oficialmente."
          : caValidation && !caValidation.valid
            ? " ⚠️ Verifique status do C.A."
            : "";
        toast.success(baseMessage + statusMessage);
      }

      // Passar dados do EPI e validação para o componente pai
      onSave(newEquipment, caValidation);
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
            <div className="flex space-x-2">
              <Input
                id="ca"
                name="ca"
                value={formData.ca}
                onChange={handleChange}
                placeholder="Ex: 12345"
                className={`flex-1 ${errors.ca ? 'border-red-500' : ''}`}
              />
              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={handleSearchCaepi}
                disabled={caSearching || !formData.ca.trim()}
                className="px-4"
              >
                {caSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span className="ml-2">Confirmar</span>
              </Button>
            </div>
            {errors.ca && <p className="text-red-500 text-xs mt-1">{errors.ca}</p>}
            {renderCaValidationStatus()}
          </div>

          {/* Descrição */}
          <div className="space-y-2">
            <Label htmlFor="description">
              Descrição do EPI *
              {isDescriptionFromCaepi && (
                <Badge variant="secondary" className="ml-2 text-xs">
                  Auto-preenchido
                </Badge>
              )}
            </Label>
            <Input
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Ex: Capacete de Segurança Branco"
              className={errors.description ? 'border-red-500' : ''}
            />
            {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
            {isDescriptionFromCaepi && (
              <p className="text-xs text-muted-foreground mt-1">
                Descrição obtida da base oficial do Ministério do Trabalho
              </p>
            )}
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
