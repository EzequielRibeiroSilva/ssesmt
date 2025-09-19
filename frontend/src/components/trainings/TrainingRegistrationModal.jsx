import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Upload, 
  X, 
  Plus, 
  AlertCircle, 
  CheckCircle,
  Loader2,
  FileText,
  MessageCircle
} from 'lucide-react';
import { trainingManagementService, trainingUtils } from '@/services/trainingManagement.service';

const TrainingRegistrationModal = ({
  isOpen,
  onClose,
  onSave,
  employee,
  existingTrainingTypes = [],
  renewingTraining = null // Treinamento que está sendo renovado
}) => {
  const [formData, setFormData] = useState({
    employeeId: '',
    trainingId: '',
    trainingName: '',
    trainingDate: '',
    instructorName: '',
    instructorEntity: '',
    validityMonths: 12,
    expirationDate: '', // Novo campo para data de vencimento
    employeeConfirmation: true,
    notes: '',
    certificate: null,
    isRenewal: false,
    renewsDeliveryId: null,
    renewalNotes: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCreateNew, setShowCreateNew] = useState(false);
  const [newTrainingType, setNewTrainingType] = useState({
    name: '',
    category: 'OUTROS',
    defaultValidityMonths: 12
  });
  const [filteredTrainingTypes, setFilteredTrainingTypes] = useState([]);

  // Resetar formulário quando modal abrir/fechar
  useEffect(() => {
    if (isOpen && employee) {
      console.log('🔄 Configurando formulário:', {
        employee: employee.name,
        renewingTraining,
        trainingId: renewingTraining?.TrainingId,
        trainingName: renewingTraining?.trainingName
      });

      setFormData({
        employeeId: employee.id,
        trainingId: renewingTraining?.TrainingId || renewingTraining?.trainingId || '',
        trainingName: renewingTraining?.trainingName || '',
        trainingDate: new Date().toISOString().split('T')[0],
        instructorName: '',
        instructorEntity: '',
        validityMonths: renewingTraining?.validityMonths || 12,
        expirationDate: '', // Será calculado automaticamente
        employeeConfirmation: true,
        notes: '',
        certificate: null,
        isRenewal: !!renewingTraining,
        renewsDeliveryId: renewingTraining?.id || null,
        renewalNotes: renewingTraining && renewingTraining.trainingDate ?
          `Renovação do treinamento realizado em ${new Date(renewingTraining.trainingDate).toLocaleDateString('pt-BR')}` :
          renewingTraining ? 'Renovação de treinamento' : ''
      });
      setErrors({});
      setShowCreateNew(false);
      setNewTrainingType({
        name: '',
        category: 'OUTROS',
        defaultValidityMonths: 12
      });
    }
  }, [isOpen, employee]);

  // Filtrar tipos de treinamento baseado na busca
  useEffect(() => {
    if (formData.trainingName) {
      const filtered = existingTrainingTypes.filter(type =>
        type.name.toLowerCase().includes(formData.trainingName.toLowerCase())
      );
      setFilteredTrainingTypes(filtered);
    } else {
      setFilteredTrainingTypes(existingTrainingTypes);
    }
  }, [formData.trainingName, existingTrainingTypes]);

  // Função para calcular data de vencimento baseada na data do treinamento e meses
  const calculateExpirationDate = (trainingDate, validityMonths) => {
    if (!trainingDate || !validityMonths) return '';

    const date = new Date(trainingDate);
    date.setMonth(date.getMonth() + parseInt(validityMonths));
    return date.toISOString().split('T')[0];
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => {
      const newData = {
        ...prev,
        [field]: value
      };

      // Auto-calcular data de vencimento quando data do treinamento ou validade mudar
      if (field === 'trainingDate' || field === 'validityMonths') {
        const trainingDate = field === 'trainingDate' ? value : prev.trainingDate;
        const validityMonths = field === 'validityMonths' ? value : prev.validityMonths;

        if (trainingDate && validityMonths) {
          newData.expirationDate = calculateExpirationDate(trainingDate, validityMonths);
        }
      }

      return newData;
    });

    // Limpar erro do campo
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  const handleTrainingSelect = (training) => {
    const validityMonths = training.defaultValidityMonths || 12;
    const expirationDate = formData.trainingDate ?
      calculateExpirationDate(formData.trainingDate, validityMonths) : '';

    setFormData(prev => ({
      ...prev,
      trainingId: training.id,
      trainingName: training.name,
      validityMonths: validityMonths,
      expirationDate: expirationDate
    }));
    setShowCreateNew(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        trainingUtils.validateCertificateFile(file);
        handleInputChange('certificate', file);
      } catch (error) {
        setErrors(prev => ({
          ...prev,
          certificate: error.message
        }));
      }
    }
  };

  const removeFile = () => {
    handleInputChange('certificate', null);
    setErrors(prev => ({
      ...prev,
      certificate: null
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.trainingName.trim()) {
      newErrors.trainingName = 'Nome do treinamento é obrigatório';
    }

    // Para renovações, verificar se temos trainingId
    if (formData.isRenewal && !formData.trainingId) {
      newErrors.trainingId = 'ID do tipo de treinamento é obrigatório para renovações';
      console.error('❌ Renovação sem trainingId:', formData);
    }

    if (!formData.trainingDate) {
      newErrors.trainingDate = 'Data do treinamento é obrigatória';
    }

    if (!formData.instructorName.trim()) {
      newErrors.instructorName = 'Nome do instrutor é obrigatório';
    }

    // Validar data de vencimento (obrigatória)
    if (!formData.expirationDate) {
      newErrors.expirationDate = 'Data de vencimento é obrigatória';
    } else {
      // Verificar se a data de vencimento é posterior à data do treinamento
      const trainingDate = new Date(formData.trainingDate);
      const expirationDate = new Date(formData.expirationDate);

      if (expirationDate <= trainingDate) {
        newErrors.expirationDate = 'Data de vencimento deve ser posterior à data do treinamento';
      }
    }

    // Manter validação de meses para compatibilidade (opcional agora)
    if (formData.validityMonths && (formData.validityMonths < 1 || formData.validityMonths > 120)) {
      newErrors.validityMonths = 'Validade deve ser entre 1 e 120 meses';
    }

    if (!formData.certificate) {
      newErrors.certificate = 'Certificado PDF é obrigatório';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      // Determinar o trainingId final
      let finalTrainingId = formData.trainingId;

      if (formData.isRenewal) {
        // Para renovações, DEVE ter trainingId
        if (!finalTrainingId) {
          console.error('❌ Renovação sem trainingId válido:', formData);
          throw new Error('Erro interno: ID do tipo de treinamento não encontrado para renovação');
        }
        console.log('🔄 Processando renovação com trainingId:', finalTrainingId);
      } else {
        // Para novos treinamentos, criar tipo se necessário
        if (!finalTrainingId && formData.trainingName) {
          console.log('🆕 Criando novo tipo de treinamento:', formData.trainingName);
          const newType = await trainingManagementService.createTrainingType({
            name: formData.trainingName,
            category: newTrainingType.category,
            defaultValidityMonths: formData.validityMonths,
            requiresCertificate: !!formData.certificate,
            requiresSignature: true,
            isActive: true
          });
          finalTrainingId = newType.data.id;
        }
      }

      const submissionData = {
        ...formData,
        trainingId: finalTrainingId
      };

      console.log('📤 DADOS COMPLETOS PARA SALVAMENTO:', submissionData);

      await onSave(submissionData);
      onClose();
    } catch (error) {
      console.error('Erro ao salvar treinamento:', error);
      setErrors({
        submit: error.response?.data?.message || 'Erro ao salvar treinamento'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!employee) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Plus className="h-5 w-5" />
            <span>
              {formData.isRenewal ? 'Renovar Treinamento' : 'Registrar Treinamento'} - {employee.name}
            </span>
          </DialogTitle>
          <DialogDescription>
            {formData.isRenewal
              ? 'Registre a renovação do treinamento vencido'
              : 'Registre um novo treinamento realizado pelo colaborador'
            }
          </DialogDescription>
          {formData.isRenewal && renewingTraining && (
            <Alert className="mt-2 border-amber-200 bg-amber-50">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">
                <strong>Renovando:</strong> {renewingTraining.trainingName}
                (realizado em {renewingTraining.trainingDate ? new Date(renewingTraining.trainingDate).toLocaleDateString('pt-BR') : 'Data não informada'})
              </AlertDescription>
            </Alert>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Informações do Colaborador */}
          <div className="bg-muted/30 p-4 rounded-lg">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Colaborador:</span> {employee.name}
              </div>
              <div>
                <span className="font-medium">Matrícula:</span> {employee.matricula}
              </div>
              <div>
                <span className="font-medium">Setor:</span> {employee.setor}
              </div>
              <div>
                <span className="font-medium">Unidade:</span> {employee.unit?.name}
              </div>
            </div>
          </div>

          {/* Tipo de Treinamento */}
          <div className="space-y-2">
            <Label htmlFor="trainingName">Tipo de Treinamento *</Label>
            <div className="space-y-2">
              <Input
                id="trainingName"
                placeholder={formData.isRenewal ? "Tipo de treinamento (pré-definido)" : "Digite ou selecione o tipo de treinamento..."}
                value={formData.trainingName}
                onChange={(e) => handleInputChange('trainingName', e.target.value)}
                className={`${errors.trainingName ? 'border-destructive' : ''} ${formData.isRenewal ? 'bg-amber-50 border-amber-200' : ''}`}
                readOnly={formData.isRenewal}
                disabled={formData.isRenewal}
              />
              
              {/* Sugestões - só aparece se não for renovação */}
              {!formData.isRenewal && formData.trainingName && filteredTrainingTypes.length > 0 && (
                <div className="border rounded-lg p-2 bg-background max-h-32 overflow-y-auto">
                  <p className="text-xs text-muted-foreground mb-2">Sugestões:</p>
                  {filteredTrainingTypes.slice(0, 5).map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => handleTrainingSelect(type)}
                      className="w-full text-left p-2 hover:bg-muted rounded text-sm"
                    >
                      <div className="font-medium">{type.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {type.category} • {type.defaultValidityMonths} meses
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Criar Novo Tipo - só aparece se não for renovação */}
              {!formData.isRenewal && formData.trainingName && filteredTrainingTypes.length === 0 && (
                <Alert className="border-primary/20 bg-primary/10">
                  <Plus className="h-4 w-4 text-primary" />
                  <AlertDescription className="text-primary">
                    <div className="flex items-center justify-between">
                      <span>Criar novo tipo: "{formData.trainingName}"</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowCreateNew(!showCreateNew)}
                        className="text-primary hover:bg-primary/20"
                      >
                        {showCreateNew ? 'Ocultar' : 'Configurar'}
                      </Button>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* Configurações do Novo Tipo */}
              {showCreateNew && (
                <div className="border rounded-lg p-4 space-y-3 bg-muted/20">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Categoria</Label>
                      <Select
                        value={newTrainingType.category}
                        onValueChange={(value) => setNewTrainingType(prev => ({
                          ...prev,
                          category: value
                        }))}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue />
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
                    </div>
                    <div>
                      <Label className="text-xs">Validade Padrão (meses)</Label>
                      <Input
                        type="number"
                        min="1"
                        max="120"
                        value={newTrainingType.defaultValidityMonths}
                        onChange={(e) => {
                          const value = parseInt(e.target.value);
                          setNewTrainingType(prev => ({
                            ...prev,
                            defaultValidityMonths: value
                          }));
                          handleInputChange('validityMonths', value);
                        }}
                        className="h-8"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
            {errors.trainingName && (
              <p className="text-sm text-destructive">{errors.trainingName}</p>
            )}
          </div>

          {/* Data do Treinamento e Data de Vencimento */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="trainingDate">Data do Treinamento *</Label>
              <Input
                id="trainingDate"
                type="date"
                value={formData.trainingDate}
                onChange={(e) => handleInputChange('trainingDate', e.target.value)}
                className={errors.trainingDate ? 'border-destructive' : ''}
              />
              {errors.trainingDate && (
                <p className="text-sm text-destructive">{errors.trainingDate}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="expirationDate">Data de Vencimento *</Label>
              <Input
                id="expirationDate"
                type="date"
                value={formData.expirationDate}
                onChange={(e) => handleInputChange('expirationDate', e.target.value)}
                className={errors.expirationDate ? 'border-destructive' : ''}
                min={formData.trainingDate || undefined}
              />
              {errors.expirationDate && (
                <p className="text-sm text-destructive">{errors.expirationDate}</p>
              )}
              {formData.trainingDate && formData.expirationDate && (
                <p className="text-xs text-muted-foreground">
                  Validade: {Math.round((new Date(formData.expirationDate) - new Date(formData.trainingDate)) / (1000 * 60 * 60 * 24 * 30.44))} meses
                </p>
              )}
            </div>
          </div>

          {/* Campo de Validade em Meses (oculto, para compatibilidade) */}
          <input
            type="hidden"
            name="validityMonths"
            value={formData.validityMonths}
          />

          {/* Instrutor */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="instructorName">Nome do Instrutor *</Label>
              <Input
                id="instructorName"
                placeholder="Ex: João Silva"
                value={formData.instructorName}
                onChange={(e) => handleInputChange('instructorName', e.target.value)}
                className={errors.instructorName ? 'border-destructive' : ''}
              />
              {errors.instructorName && (
                <p className="text-sm text-destructive">{errors.instructorName}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="instructorEntity">Empresa/Entidade</Label>
              <Input
                id="instructorEntity"
                placeholder="Ex: SENAI, Empresa XYZ"
                value={formData.instructorEntity}
                onChange={(e) => handleInputChange('instructorEntity', e.target.value)}
              />
            </div>
          </div>

          {/* Upload de Certificado */}
          <div className="space-y-2">
            <Label>Certificado PDF (Obrigatório)</Label>
            {!formData.certificate ? (
              <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
                <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground mb-2">
                  Arraste um arquivo PDF ou clique para selecionar
                </p>
                <p className="text-xs text-muted-foreground mb-3">
                  Apenas arquivos PDF até 10MB
                </p>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="hidden"
                  id="certificate-upload"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById('certificate-upload').click()}
                >
                  Selecionar PDF
                </Button>
              </div>
            ) : (
              <div className="border rounded-lg p-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{formData.certificate.name}</span>
                    <Badge variant="outline" className="text-xs">
                      {(formData.certificate.size / 1024 / 1024).toFixed(1)} MB
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={removeFile}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
            {errors.certificate && (
              <p className="text-sm text-destructive">{errors.certificate}</p>
            )}
          </div>

          {/* Confirmação WhatsApp */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center space-x-3">
              <MessageCircle className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium">Enviar confirmação via WhatsApp</p>
                <p className="text-sm text-muted-foreground">
                  {employee.phone ? `Para: ${employee.phone}` : 'Telefone não cadastrado'}
                </p>
              </div>
            </div>
            <Switch
              checked={formData.employeeConfirmation && !!employee.phone}
              onCheckedChange={(checked) => handleInputChange('employeeConfirmation', checked)}
              disabled={!employee.phone}
            />
          </div>

          {/* Observações - Condicional baseado no tipo */}
          {formData.isRenewal ? (
            /* Observações da Renovação - para renovações */
            <div className="space-y-2">
              <Label htmlFor="renewalNotes" className="text-amber-700">
                Observações da Renovação
              </Label>
              <Textarea
                id="renewalNotes"
                placeholder="Motivo da renovação, observações específicas..."
                value={formData.renewalNotes}
                onChange={(e) => handleInputChange('renewalNotes', e.target.value)}
                rows={3}
                className="border-amber-200 focus:border-amber-400"
              />
            </div>
          ) : (
            /* Observações gerais - para treinamentos novos */
            <div className="space-y-2">
              <Label htmlFor="notes">Observações</Label>
              <Textarea
                id="notes"
                placeholder="Observações adicionais sobre o treinamento..."
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                rows={3}
              />
            </div>
          )}

          {/* Erro de Submissão */}
          {errors.submit && (
            <Alert className="border-destructive/20 bg-destructive/10">
              <AlertCircle className="h-4 w-4 text-destructive" />
              <AlertDescription className="text-destructive">
                {errors.submit}
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {formData.isRenewal ? 'Renovando...' : 'Registrando...'}
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {formData.isRenewal ? 'Renovar Treinamento' : 'Registrar Treinamento'}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TrainingRegistrationModal;
