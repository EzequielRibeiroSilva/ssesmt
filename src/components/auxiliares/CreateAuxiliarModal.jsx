import React, { useState, useEffect } from 'react';
import { X, User, Mail, Phone, Building, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { createAuxiliar } from '@/services/auxiliarService';
import { getAllUnits } from '@/services/unit.service';

const CreateAuxiliarModal = ({ open, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    unitIds: []
  });
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingUnits, setLoadingUnits] = useState(true);
  const [errors, setErrors] = useState({});

  const { toast } = useToast();

  const loadUnits = async () => {
    try {
      setLoadingUnits(true);
      const unitsData = await getAllUnits();
      setUnits(unitsData);
    } catch (error) {
      console.error('Erro ao carregar unidades:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as unidades.",
        variant: "destructive",
      });
    } finally {
      setLoadingUnits(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadUnits();
      // Reset form when modal opens
      setFormData({
        name: '',
        email: '',
        phone: '',
        password: '',
        unitIds: []
      });
      setErrors({});
    }
  }, [open]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email é obrigatório';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    if (!formData.password.trim()) {
      newErrors.password = 'Senha é obrigatória';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Senha deve ter pelo menos 6 caracteres';
    }

    if (formData.unitIds.length === 0) {
      newErrors.unitIds = 'Selecione pelo menos uma unidade';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      await createAuxiliar(formData);
      onSuccess();
    } catch (error) {
      console.error('Erro ao criar auxiliar:', error);

      // Tratamento específico para email duplicado
      if (error.message.includes('Email já está em uso')) {
        setErrors(prev => ({ ...prev, email: 'Este email já está cadastrado no sistema' }));
        toast({
          title: "Email já existe",
          description: "Este email já está sendo usado. Tente outro email.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erro",
          description: error.message || "Não foi possível criar o auxiliar.",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const generateEmailSuggestion = (name) => {
    if (!name) return '';

    // Remover acentos e caracteres especiais
    const cleanName = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z\s]/g, '')
      .trim();

    // Pegar primeiro e último nome
    const nameParts = cleanName.split(' ').filter(part => part.length > 0);
    if (nameParts.length === 0) return '';

    const firstName = nameParts[0];
    const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';

    // Gerar sugestão de email
    const emailBase = lastName ? `${firstName}.${lastName}` : firstName;
    return `${emailBase}@auxiliar.com`;
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Auto-sugerir email baseado no nome
    if (field === 'name' && value && !formData.email) {
      const suggestedEmail = generateEmailSuggestion(value);
      setFormData(prev => ({ ...prev, email: suggestedEmail }));
    }

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleUnitToggle = (unitId, checked) => {
    setFormData(prev => ({
      ...prev,
      unitIds: checked 
        ? [...prev.unitIds, unitId]
        : prev.unitIds.filter(id => id !== unitId)
    }));
    // Clear error when user selects units
    if (errors.unitIds) {
      setErrors(prev => ({ ...prev, unitIds: '' }));
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <Card className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Criar Novo Auxiliar
            </CardTitle>
            <CardDescription>
              Crie um auxiliar para ajudar nas atividades de EPI
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Dados Pessoais */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Dados Pessoais</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome Completo *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="name"
                      placeholder="Digite o nome completo"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      className={`pl-10 ${errors.name ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.name && <p className="text-sm text-red-500">{errors.name}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Telefone</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      placeholder="(11) 99999-9999"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="auxiliar@email.com"
                        value={formData.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        className={`pl-10 ${errors.email ? 'border-red-500' : ''}`}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (formData.name) {
                          const suggestedEmail = generateEmailSuggestion(formData.name);
                          handleInputChange('email', suggestedEmail);
                        }
                      }}
                      disabled={!formData.name}
                      title="Gerar email baseado no nome"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                  {errors.email && <p className="text-sm text-red-500">{errors.email}</p>}
                  {formData.email && formData.email.includes('@auxiliar.com') && (
                    <p className="text-xs text-muted-foreground">
                      💡 Email gerado automaticamente. Você pode editá-lo se necessário.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Senha *</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Mínimo 6 caracteres"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className={errors.password ? 'border-red-500' : ''}
                  />
                  {errors.password && <p className="text-sm text-red-500">{errors.password}</p>}
                </div>
              </div>
            </div>

            {/* Unidades */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Unidades Permitidas *
                </h3>
                <p className="text-sm text-muted-foreground">
                  Selecione as unidades que o auxiliar poderá acessar
                </p>
              </div>

              {loadingUnits ? (
                <div className="flex items-center justify-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                  <span className="ml-2 text-sm text-muted-foreground">Carregando unidades...</span>
                </div>
              ) : (
                <div className="space-y-3 max-h-40 overflow-y-auto border rounded-md p-3">
                  {units.map((unit) => (
                    <div key={unit.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`unit-${unit.id}`}
                        checked={formData.unitIds.includes(unit.id)}
                        onCheckedChange={(checked) => handleUnitToggle(unit.id, checked)}
                      />
                      <Label htmlFor={`unit-${unit.id}`} className="text-sm font-normal">
                        {unit.name} {unit.isMainUnit && '(Matriz)'}
                      </Label>
                    </div>
                  ))}
                </div>
              )}
              {errors.unitIds && <p className="text-sm text-red-500">{errors.unitIds}</p>}
            </div>

            {/* Botões */}
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading || loadingUnits}>
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Criando...
                  </>
                ) : (
                  'Criar Auxiliar'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default CreateAuxiliarModal;
