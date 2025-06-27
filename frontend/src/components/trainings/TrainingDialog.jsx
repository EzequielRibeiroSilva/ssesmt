import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const TrainingDialog = ({ isOpen, onClose, onSave, training }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    defaultValidityMonths: 12,
    requiresCertificate: false,
    requiresSignature: true,
    normativeReference: '',
    isActive: true
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Resetar formulário quando o diálogo abrir/fechar
  useEffect(() => {
    if (isOpen) {
      if (training) {
        setFormData({
          name: training.name || '',
          description: training.description || '',
          category: training.category || '',
          defaultValidityMonths: training.defaultValidityMonths || 12,
          requiresCertificate: training.requiresCertificate || false,
          requiresSignature: training.requiresSignature || true,
          normativeReference: training.normativeReference || '',
          isActive: training.isActive !== undefined ? training.isActive : true
        });
      } else {
        setFormData({
          name: '',
          description: '',
          category: '',
          defaultValidityMonths: 12,
          requiresCertificate: false,
          requiresSignature: true,
          normativeReference: '',
          isActive: true
        });
      }
      setErrors({});
    }
  }, [isOpen, training]);

  // Validar formulário
  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    } else if (formData.name.length < 3) {
      newErrors.name = 'Nome deve ter pelo menos 3 caracteres';
    } else if (formData.name.length > 255) {
      newErrors.name = 'Nome deve ter no máximo 255 caracteres';
    }

    if (!formData.category) {
      newErrors.category = 'Categoria é obrigatória';
    }

    if (formData.description && formData.description.length > 1000) {
      newErrors.description = 'Descrição deve ter no máximo 1000 caracteres';
    }

    if (formData.normativeReference && formData.normativeReference.length > 100) {
      newErrors.normativeReference = 'Referência normativa deve ter no máximo 100 caracteres';
    }

    if (!formData.defaultValidityMonths || formData.defaultValidityMonths < 1 || formData.defaultValidityMonths > 120) {
      newErrors.defaultValidityMonths = 'Validade deve ser entre 1 e 120 meses';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Manipular mudanças nos inputs
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Limpar erro do campo quando o usuário começar a digitar
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  // Submeter formulário
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave(formData);
    } catch (error) {
      console.error('Erro ao salvar treinamento:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {training ? 'Editar Treinamento' : 'Novo Treinamento'}
          </DialogTitle>
          <DialogDescription>
            {training 
              ? 'Edite as informações do treinamento abaixo.'
              : 'Preencha as informações para criar um novo treinamento.'
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nome */}
          <div className="space-y-2">
            <Label htmlFor="name">Nome *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="Ex: Uso Seguro de EPIs"
              className={errors.name ? 'border-destructive' : ''}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name}</p>
            )}
          </div>

          {/* Categoria */}
          <div className="space-y-2">
            <Label htmlFor="category">Categoria *</Label>
            <Select
              value={formData.category}
              onValueChange={(value) => handleInputChange('category', value)}
            >
              <SelectTrigger className={errors.category ? 'border-destructive' : ''}>
                <SelectValue placeholder="Selecione uma categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EPI">EPI</SelectItem>
                <SelectItem value="SEGURANCA">Segurança</SelectItem>
                <SelectItem value="SAUDE">Saúde</SelectItem>
                <SelectItem value="AMBIENTAL">Ambiental</SelectItem>
                <SelectItem value="OPERACIONAL">Operacional</SelectItem>
                <SelectItem value="OUTROS">Outros</SelectItem>
              </SelectContent>
            </Select>
            {errors.category && (
              <p className="text-sm text-destructive">{errors.category}</p>
            )}
          </div>

          {/* Descrição */}
          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Descreva o conteúdo e objetivos do treinamento..."
              rows={3}
              className={errors.description ? 'border-destructive' : ''}
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description}</p>
            )}
          </div>

          {/* Validade padrão */}
          <div className="space-y-2">
            <Label htmlFor="validity">Validade Padrão (meses) *</Label>
            <Input
              id="validity"
              type="number"
              min="1"
              max="120"
              value={formData.defaultValidityMonths}
              onChange={(e) => handleInputChange('defaultValidityMonths', parseInt(e.target.value) || 1)}
              className={errors.defaultValidityMonths ? 'border-destructive' : ''}
            />
            {errors.defaultValidityMonths && (
              <p className="text-sm text-destructive">{errors.defaultValidityMonths}</p>
            )}
          </div>

          {/* Referência normativa */}
          <div className="space-y-2">
            <Label htmlFor="normative">Referência Normativa</Label>
            <Input
              id="normative"
              value={formData.normativeReference}
              onChange={(e) => handleInputChange('normativeReference', e.target.value)}
              placeholder="Ex: NR-6, NR-35, ISO 45002"
              className={errors.normativeReference ? 'border-destructive' : ''}
            />
            {errors.normativeReference && (
              <p className="text-sm text-destructive">{errors.normativeReference}</p>
            )}
          </div>

          {/* Requisitos */}
          <div className="space-y-4">
            <Label>Requisitos</Label>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="certificate">Requer Certificado</Label>
                <p className="text-sm text-muted-foreground">
                  Exigir upload de certificado nas realizações
                </p>
              </div>
              <Switch
                id="certificate"
                checked={formData.requiresCertificate}
                onCheckedChange={(checked) => handleInputChange('requiresCertificate', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="signature">Requer Assinatura</Label>
                <p className="text-sm text-muted-foreground">
                  Exigir assinatura digital do funcionário
                </p>
              </div>
              <Switch
                id="signature"
                checked={formData.requiresSignature}
                onCheckedChange={(checked) => handleInputChange('requiresSignature', checked)}
              />
            </div>

            {training && (
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="active">Treinamento Ativo</Label>
                  <p className="text-sm text-muted-foreground">
                    Permitir novas realizações deste treinamento
                  </p>
                </div>
                <Switch
                  id="active"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => handleInputChange('isActive', checked)}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : (training ? 'Atualizar' : 'Criar')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TrainingDialog;
