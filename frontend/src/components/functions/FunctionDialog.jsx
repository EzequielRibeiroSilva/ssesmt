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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import api from '@/services/api';

const FunctionDialog = ({ open, onOpenChange, functionData, onSaved }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    riskLevel: 'nao_especificado',
    sectorId: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [sectors, setSectors] = useState([]);
  const [loadingSectors, setLoadingSectors] = useState(false);
  const { toast } = useToast();

  const isEditing = !!functionData;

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

  // Resetar form quando dialog abre/fecha
  useEffect(() => {
    if (open) {
      loadSectors();
      if (functionData) {
        setFormData({
          name: functionData.name || '',
          description: functionData.description || '',
          riskLevel: functionData.riskLevel || 'nao_especificado',
          sectorId: functionData.sectorId || 'none'
        });
      } else {
        setFormData({
          name: '',
          description: '',
          riskLevel: 'nao_especificado',
          sectorId: 'none'
        });
      }
      setErrors({});
    }
  }, [open, functionData]);

  // Validar formulário
  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nome da função é obrigatório';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Nome deve ter pelo menos 2 caracteres';
    } else if (formData.name.trim().length > 100) {
      newErrors.name = 'Nome deve ter no máximo 100 caracteres';
    }

    if (formData.description && formData.description.length > 1000) {
      newErrors.description = 'Descrição deve ter no máximo 1000 caracteres';
    }

    if (formData.riskLevel && !['baixo', 'médio', 'alto'].includes(formData.riskLevel)) {
      newErrors.riskLevel = 'Nível de risco inválido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Salvar função
  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        riskLevel: formData.riskLevel && formData.riskLevel !== 'nao_especificado' ? formData.riskLevel : null,
        sectorId: formData.sectorId && formData.sectorId !== 'none' ? formData.sectorId : null
      };

      if (isEditing) {
        await api.put(`/functions/${functionData.id}`, payload);
        toast({
          title: "Sucesso",
          description: "Função atualizada com sucesso",
        });
      } else {
        await api.post('/functions', payload);
        toast({
          title: "Sucesso",
          description: "Função criada com sucesso",
        });
      }

      onSaved();
    } catch (error) {
      console.error('Erro ao salvar função:', error);
      
      if (error.response?.data?.errors) {
        // Erros de validação do backend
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
          description: error.response?.data?.message || "Não foi possível salvar a função",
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
    
    // Limpar erro do campo quando usuário digita
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Editar Função' : 'Nova Função'}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? 'Atualize as informações da função'
              : 'Crie uma nova função para organizar os EPIs por categoria'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Nome */}
          <div className="grid gap-2">
            <Label htmlFor="name">
              Nome da Função <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              placeholder="Ex: Soldador, Eletricista, Operador de Máquina"
              value={formData.name}
              onChange={(e) => updateField('name', e.target.value)}
              className={errors.name ? 'border-destructive' : ''}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name}</p>
            )}
          </div>

          {/* Descrição */}
          <div className="grid gap-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              placeholder="Descreva as responsabilidades e características desta função..."
              value={formData.description}
              onChange={(e) => updateField('description', e.target.value)}
              className={errors.description ? 'border-destructive' : ''}
              rows={3}
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description}</p>
            )}
            <p className="text-xs text-muted-foreground">
              {formData.description.length}/1000 caracteres
            </p>
          </div>

          {/* Setor */}
          <div className="grid gap-2">
            <Label htmlFor="sector">Setor (Opcional)</Label>
            {loadingSectors ? (
              <div className="flex items-center space-x-2 py-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm text-muted-foreground">Carregando setores...</span>
              </div>
            ) : (
              <Select
                value={formData.sectorId}
                onValueChange={(value) => updateField('sectorId', value)}
              >
                <SelectTrigger className={errors.sectorId ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Selecione um setor (opcional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem setor específico</SelectItem>
                  {sectors.map((sector) => (
                    <SelectItem key={sector.id} value={sector.id}>
                      {sector.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {errors.sectorId && (
              <p className="text-sm text-destructive">{errors.sectorId}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Vincule esta função a um setor específico para facilitar o cadastro de colaboradores
            </p>
          </div>

          {/* Nível de Risco */}
          <div className="grid gap-2">
            <Label htmlFor="riskLevel">
              Nível de Risco
            </Label>
            <Select
              value={formData.riskLevel}
              onValueChange={(value) => updateField('riskLevel', value)}
            >
              <SelectTrigger className={errors.riskLevel ? 'border-destructive' : ''}>
                <SelectValue placeholder="Selecione o nível de risco" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nao_especificado">
                  <div className="flex items-center">
                    <div className="w-2 h-2 rounded-full bg-gray-400 mr-2"></div>
                    Não especificado
                  </div>
                </SelectItem>
                <SelectItem value="baixo">
                  <div className="flex items-center">
                    <div className="w-2 h-2 rounded-full bg-green-500 mr-2"></div>
                    Baixo
                  </div>
                </SelectItem>
                <SelectItem value="médio">
                  <div className="flex items-center">
                    <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2"></div>
                    Médio
                  </div>
                </SelectItem>
                <SelectItem value="alto">
                  <div className="flex items-center">
                    <div className="w-2 h-2 rounded-full bg-red-500 mr-2"></div>
                    Alto
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            {errors.riskLevel && (
              <p className="text-sm text-destructive">{errors.riskLevel}</p>
            )}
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
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Salvando...
              </>
            ) : (
              isEditing ? 'Atualizar' : 'Criar'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default FunctionDialog;
