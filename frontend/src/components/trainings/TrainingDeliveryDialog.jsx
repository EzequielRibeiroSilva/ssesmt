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
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
import { trainingService } from '@/services/training.service';
import employeeService from '@/services/employee.service';
import api from '@/services/api';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Mail, Shield } from 'lucide-react';

const TrainingDeliveryDialog = ({ isOpen, onClose, onSave, delivery }) => {
  const [formData, setFormData] = useState({
    employeeId: '',
    trainingId: '',
    trainingDate: '',
    instructorName: '',
    instructorEntity: '',
    validityMonths: 12,
    employeeConfirmation: false,
    notes: '',
    certificate: null
  });

  // Estados para confirmação digital
  const [useEmailConfirmation, setUseEmailConfirmation] = useState(false);
  const [employeeEmail, setEmployeeEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [trainings, setTrainings] = useState([]);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  // Função para validar email
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Função para enviar confirmação por email
  const sendEmailConfirmation = async (deliveryId) => {
    if (!useEmailConfirmation || !employeeEmail) {
      return { success: true, skipped: true };
    }

    try {
      setSendingEmail(true);
      console.log('📧 Enviando confirmação de treinamento por email...');

      const response = await api.post('/confirmations/training', {
        employeeId: formData.employeeId,
        documentId: deliveryId,
        email: employeeEmail,
        expirationDays: 7
      });

      if (response.data.success) {
        console.log('✅ Email de confirmação de treinamento enviado com sucesso');
        toast({
          title: "Email enviado!",
          description: "Email de confirmação enviado com sucesso!",
        });
        return { success: true, data: response.data.data };
      } else {
        throw new Error(response.data.message || 'Erro ao enviar email');
      }
    } catch (error) {
      console.error('❌ Erro ao enviar email de confirmação:', error);
      toast({
        title: "Erro no email",
        description: `Erro ao enviar email: ${error.message}`,
        variant: "destructive",
      });
      return { success: false, error: error.message };
    } finally {
      setSendingEmail(false);
    }
  };

  const { toast } = useToast();
  const { selectedUnit } = useUnit();

  // Carregar dados necessários
  const loadData = async () => {
    try {
      setLoadingData(true);
      
      const params = {};
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      const [employeesResponse, trainingsResponse] = await Promise.all([
        employeeService.getAll(selectedUnit?.id),
        trainingService.getAll(params)
      ]);

      setEmployees(employeesResponse || []);
      setTrainings(trainingsResponse.data || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar funcionários e treinamentos",
        variant: "destructive",
      });
    } finally {
      setLoadingData(false);
    }
  };

  // Resetar formulário quando o diálogo abrir/fechar
  useEffect(() => {
    if (isOpen) {
      loadData();
      
      if (delivery) {
        setFormData({
          employeeId: delivery.EmployeeId || '',
          trainingId: delivery.TrainingId || '',
          trainingDate: delivery.trainingDate ? delivery.trainingDate.split('T')[0] : '',
          instructorName: delivery.instructorName || '',
          instructorEntity: delivery.instructorEntity || '',
          validityMonths: delivery.validityMonths || 12,
          employeeConfirmation: delivery.employeeConfirmation || false,
          notes: delivery.notes || '',
          certificate: null
        });
      } else {
        setFormData({
          employeeId: '',
          trainingId: '',
          trainingDate: new Date().toISOString().split('T')[0],
          instructorName: '',
          instructorEntity: '',
          validityMonths: 12,
          employeeConfirmation: false,
          notes: '',
          certificate: null
        });
      }
      setErrors({});
      setUseEmailConfirmation(false);
      setEmployeeEmail('');
      setEmailError('');
    }
  }, [isOpen, delivery]);

  // Atualizar validade quando treinamento mudar
  useEffect(() => {
    if (formData.trainingId && trainings.length > 0) {
      const selectedTraining = trainings.find(t => t.id === formData.trainingId);
      if (selectedTraining && !delivery) {
        setFormData(prev => ({
          ...prev,
          validityMonths: selectedTraining.defaultValidityMonths || 12
        }));
      }
    }
  }, [formData.trainingId, trainings, delivery]);

  // Validar formulário
  const validateForm = () => {
    const newErrors = {};

    if (!formData.employeeId) {
      newErrors.employeeId = 'Funcionário é obrigatório';
    }

    if (!formData.trainingId) {
      newErrors.trainingId = 'Treinamento é obrigatório';
    }

    if (!formData.trainingDate) {
      newErrors.trainingDate = 'Data do treinamento é obrigatória';
    } else {
      const trainingDate = new Date(formData.trainingDate);
      const today = new Date();
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(today.getFullYear() - 1);

      if (trainingDate > today) {
        newErrors.trainingDate = 'Data do treinamento não pode ser futura';
      } else if (trainingDate < oneYearAgo) {
        newErrors.trainingDate = 'Data do treinamento não pode ser anterior a 1 ano';
      }
    }

    if (!formData.instructorName.trim()) {
      newErrors.instructorName = 'Nome do instrutor é obrigatório';
    } else if (formData.instructorName.length < 2) {
      newErrors.instructorName = 'Nome do instrutor deve ter pelo menos 2 caracteres';
    }

    if (formData.instructorEntity && formData.instructorEntity.length > 255) {
      newErrors.instructorEntity = 'Entidade do instrutor deve ter no máximo 255 caracteres';
    }

    if (!formData.validityMonths || formData.validityMonths < 1 || formData.validityMonths > 120) {
      newErrors.validityMonths = 'Validade deve ser entre 1 e 120 meses';
    }

    if (formData.notes && formData.notes.length > 1000) {
      newErrors.notes = 'Observações devem ter no máximo 1000 caracteres';
    }

    // Validar email se confirmação por email estiver habilitada
    if (useEmailConfirmation) {
      if (!employeeEmail) {
        newErrors.employeeEmail = 'Email é obrigatório para confirmação digital';
      } else if (!validateEmail(employeeEmail)) {
        newErrors.employeeEmail = 'Email inválido';
      }
    }

    // Validar arquivo de certificado se fornecido
    if (formData.certificate) {
      try {
        const allowedTypes = [
          'application/pdf',
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/webp',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];

        if (!allowedTypes.includes(formData.certificate.type)) {
          newErrors.certificate = 'Tipo de arquivo não permitido. Use: PDF, JPEG, PNG, WebP, DOC ou DOCX';
        } else if (formData.certificate.size > 10 * 1024 * 1024) {
          newErrors.certificate = 'Arquivo muito grande. Tamanho máximo: 10MB';
        }
      } catch (error) {
        newErrors.certificate = 'Erro ao validar arquivo';
      }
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

  // Auto-preencher email quando funcionário é selecionado
  useEffect(() => {
    if (formData.employeeId && employees.length > 0) {
      const selectedEmployee = employees.find(emp => emp.id === formData.employeeId);
      if (selectedEmployee && selectedEmployee.email) {
        setEmployeeEmail(selectedEmployee.email);
        setEmailError('');
        console.log(`📧 Email auto-preenchido: ${selectedEmployee.email}`);
      }
    }
  }, [formData.employeeId, employees]);

  // Manipular upload de arquivo
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    handleInputChange('certificate', file);
  };

  // Submeter formulário
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      // Salvar a realização de treinamento
      const result = await onSave(formData);

      // Se salvou com sucesso e tem confirmação por email, enviar email
      if (result && result.id && useEmailConfirmation) {
        console.log('📧 Enviando confirmação por email...');
        const emailResult = await sendEmailConfirmation(result.id);

        if (!emailResult.success) {
          console.warn('⚠️ Falha no envio de email, mas treinamento foi salvo:', emailResult.error);
          // Não bloquear o processo se o email falhar
        }
      }
    } catch (error) {
      console.error('Erro ao salvar realização:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {delivery ? 'Editar Realização' : 'Nova Realização de Treinamento'}
          </DialogTitle>
          <DialogDescription>
            {delivery 
              ? 'Edite as informações da realização de treinamento.'
              : 'Registre uma nova realização de treinamento.'
            }
          </DialogDescription>
        </DialogHeader>

        {loadingData ? (
          <div className="flex justify-center py-8">
            <p className="text-muted-foreground">Carregando dados...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Funcionário */}
            <div className="space-y-2">
              <Label htmlFor="employee">Funcionário *</Label>
              <Select
                value={formData.employeeId}
                onValueChange={(value) => handleInputChange('employeeId', value)}
                disabled={!!delivery}
              >
                <SelectTrigger className={errors.employeeId ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Selecione um funcionário" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name} - {employee.matricula}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.employeeId && (
                <p className="text-sm text-destructive">{errors.employeeId}</p>
              )}
            </div>

            {/* Treinamento */}
            <div className="space-y-2">
              <Label htmlFor="training">Treinamento *</Label>
              <Select
                value={formData.trainingId}
                onValueChange={(value) => handleInputChange('trainingId', value)}
                disabled={!!delivery}
              >
                <SelectTrigger className={errors.trainingId ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Selecione um treinamento" />
                </SelectTrigger>
                <SelectContent>
                  {trainings.filter(t => t.isActive).length > 0 ? (
                    trainings.filter(t => t.isActive).map((training) => (
                      <SelectItem key={training.id} value={training.id}>
                        {training.name} - {training.category}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="" disabled>
                      Não há treinamentos registrados no sistema
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {errors.trainingId && (
                <p className="text-sm text-destructive">{errors.trainingId}</p>
              )}
            </div>

            {/* Data do treinamento */}
            <div className="space-y-2">
              <Label htmlFor="date">Data do Treinamento *</Label>
              <Input
                id="date"
                type="date"
                value={formData.trainingDate}
                onChange={(e) => handleInputChange('trainingDate', e.target.value)}
                className={errors.trainingDate ? 'border-destructive' : ''}
              />
              {errors.trainingDate && (
                <p className="text-sm text-destructive">{errors.trainingDate}</p>
              )}
            </div>

            {/* Instrutor */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="instructor">Nome do Instrutor *</Label>
                <Input
                  id="instructor"
                  value={formData.instructorName}
                  onChange={(e) => handleInputChange('instructorName', e.target.value)}
                  placeholder="Nome completo do instrutor"
                  className={errors.instructorName ? 'border-destructive' : ''}
                />
                {errors.instructorName && (
                  <p className="text-sm text-destructive">{errors.instructorName}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="entity">Entidade/Empresa</Label>
                <Input
                  id="entity"
                  value={formData.instructorEntity}
                  onChange={(e) => handleInputChange('instructorEntity', e.target.value)}
                  placeholder="Empresa ou instituição"
                  className={errors.instructorEntity ? 'border-destructive' : ''}
                />
                {errors.instructorEntity && (
                  <p className="text-sm text-destructive">{errors.instructorEntity}</p>
                )}
              </div>
            </div>

            {/* Validade */}
            <div className="space-y-2">
              <Label htmlFor="validity">Validade (meses) *</Label>
              <Input
                id="validity"
                type="number"
                min="1"
                max="120"
                value={formData.validityMonths}
                onChange={(e) => handleInputChange('validityMonths', parseInt(e.target.value) || 1)}
                className={errors.validityMonths ? 'border-destructive' : ''}
              />
              {errors.validityMonths && (
                <p className="text-sm text-destructive">{errors.validityMonths}</p>
              )}
            </div>

            {/* Certificado */}
            <div className="space-y-2">
              <Label htmlFor="certificate">Certificado</Label>
              <Input
                id="certificate"
                type="file"
                onChange={handleFileChange}
                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                className={errors.certificate ? 'border-destructive' : ''}
              />
              <p className="text-sm text-muted-foreground">
                Formatos aceitos: PDF, JPEG, PNG, WebP, DOC, DOCX (máx. 10MB)
              </p>
              {errors.certificate && (
                <p className="text-sm text-destructive">{errors.certificate}</p>
              )}
            </div>

            {/* Confirmação do funcionário */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="confirmation">Funcionário Confirmou</Label>
                <p className="text-sm text-muted-foreground">
                  O funcionário confirmou a participação no treinamento
                </p>
              </div>
              <Switch
                id="confirmation"
                checked={formData.employeeConfirmation}
                onCheckedChange={(checked) => handleInputChange('employeeConfirmation', checked)}
              />
            </div>

            {/* Observações */}
            <div className="space-y-2">
              <Label htmlFor="notes">Observações</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Observações sobre o treinamento..."
                rows={3}
                className={errors.notes ? 'border-destructive' : ''}
              />
              {errors.notes && (
                <p className="text-sm text-destructive">{errors.notes}</p>
              )}
            </div>

            {/* Opção de Confirmação Digital */}
            <div className="space-y-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Método de Confirmação</Label>
                <Badge variant="outline" className="text-xs">
                  {useEmailConfirmation ? 'Email' : 'Manual'}
                </Badge>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="emailConfirmationTraining"
                  checked={useEmailConfirmation}
                  onChange={(e) => {
                    setUseEmailConfirmation(e.target.checked);
                    if (!e.target.checked) {
                      setEmployeeEmail('');
                      setEmailError('');
                    }
                  }}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <Label htmlFor="emailConfirmationTraining" className="text-sm font-normal cursor-pointer">
                  Enviar confirmação por email
                  <Badge variant="secondary" className="ml-2 text-xs">
                    Recomendado
                  </Badge>
                </Label>
              </div>

              {useEmailConfirmation && (
                <div className="space-y-2 ml-6">
                  <Label htmlFor="employeeEmailTraining">Email do Funcionário *</Label>
                  <Input
                    id="employeeEmailTraining"
                    type="email"
                    value={employeeEmail}
                    onChange={(e) => {
                      setEmployeeEmail(e.target.value);
                      if (emailError) setEmailError('');
                    }}
                    placeholder="funcionario@empresa.com"
                    className={emailError || errors.employeeEmail ? 'border-red-500' : ''}
                  />
                  {(emailError || errors.employeeEmail) && (
                    <p className="text-sm text-red-600">{emailError || errors.employeeEmail}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    O funcionário receberá um email para confirmar digitalmente a participação no treinamento
                  </p>
                </div>
              )}

              <p className="text-xs text-muted-foreground">
                {useEmailConfirmation
                  ? "Confirmação digital por email - mais prática e com maior validade jurídica"
                  : "Confirmação manual será necessária"
                }
              </p>
            </div>

            {/* Status da confirmação por email */}
            {useEmailConfirmation && employeeEmail && (
              <Alert>
                <Mail className="h-4 w-4" />
                <AlertDescription>
                  Confirmação por email configurada para: <strong>{employeeEmail}</strong>
                  <Badge variant="outline" className="ml-2">
                    Confirmação Digital
                  </Badge>
                </AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={
                  isSubmitting ||
                  sendingEmail ||
                  (useEmailConfirmation && !employeeEmail)
                }
              >
                {sendingEmail ? 'Enviando email...' :
                 isSubmitting ? 'Salvando...' :
                 (delivery ? 'Atualizar' : 'Registrar')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TrainingDeliveryDialog;
