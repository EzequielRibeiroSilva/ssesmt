import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  User, 
  FileText, 
  AlertTriangle, 
  RotateCcw,
  Loader2,
  CheckCircle
} from 'lucide-react';
import { trainingRenewalService, renewalUtils } from '@/services/trainingRenewal.service';
import RenewableTrainingCard from './RenewableTrainingCard';

const TrainingRenewalModal = ({ 
  isOpen, 
  onClose, 
  employee,
  onSuccess 
}) => {
  const [loading, setLoading] = useState(false);
  const [loadingRenewable, setLoadingRenewable] = useState(false);
  const [renewableData, setRenewableData] = useState(null);
  const [selectedRenewal, setSelectedRenewal] = useState(null);
  const [formData, setFormData] = useState({
    trainingId: '',
    trainingDate: '',
    instructorName: '',
    instructorEntity: '',
    validityMonths: '',
    renewalNotes: '',
    notes: ''
  });
  const [errors, setErrors] = useState([]);

  // Carregar treinamentos renováveis quando modal abre
  useEffect(() => {
    console.log('🔄 Modal de renovação - isOpen:', isOpen, 'employee:', employee?.name);
    if (isOpen && employee?.id) {
      console.log('🔄 Carregando treinamentos renováveis para:', employee.name);
      loadRenewableTrainings();
    }
  }, [isOpen, employee?.id]);

  // Resetar form quando modal fecha
  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const loadRenewableTrainings = async () => {
    setLoadingRenewable(true);
    try {
      const result = await trainingRenewalService.getRenewableTrainings(employee.id);
      if (result.success) {
        setRenewableData(result.data);
      } else {
        setErrors([result.error]);
      }
    } catch (error) {
      setErrors(['Erro ao carregar treinamentos renováveis']);
    } finally {
      setLoadingRenewable(false);
    }
  };

  const resetForm = () => {
    setFormData({
      trainingId: '',
      trainingDate: '',
      instructorName: '',
      instructorEntity: '',
      validityMonths: '',
      renewalNotes: '',
      notes: ''
    });
    setSelectedRenewal(null);
    setErrors([]);
    setRenewableData(null);
  };

  const handleRenewalSelect = (renewalId) => {
    const renewal = renewableData?.renewableTrainings?.find(r => r.id === renewalId);
    if (renewal) {
      setSelectedRenewal(renewal);
      // Pre-preencher tipo de treinamento se disponível
      if (renewal.training?.id) {
        setFormData(prev => ({
          ...prev,
          trainingId: renewal.training.id
        }));
      }
    } else {
      setSelectedRenewal(null);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Limpar erros quando usuário digita
    if (errors.length > 0) {
      setErrors([]);
    }
  };

  const handleSubmit = async () => {
    if (!selectedRenewal) {
      setErrors(['Selecione um treinamento para renovar']);
      return;
    }

    const renewalData = {
      employeeId: employee.id,
      trainingId: formData.trainingId,
      renewsDeliveryId: selectedRenewal.id,
      trainingDate: formData.trainingDate,
      instructorName: formData.instructorName,
      instructorEntity: formData.instructorEntity,
      validityMonths: formData.validityMonths ? parseInt(formData.validityMonths) : undefined,
      renewalNotes: formData.renewalNotes,
      notes: formData.notes
    };

    // Validar dados
    const validation = renewalUtils.validateRenewalData(renewalData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setLoading(true);
    try {
      const result = await trainingRenewalService.registerRenewal(renewalData);
      if (result.success) {
        onSuccess?.(result.data);
        onClose();
      } else {
        setErrors([result.error]);
      }
    } catch (error) {
      setErrors(['Erro ao registrar renovação']);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" aria-describedby="renewal-modal-description">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <RotateCcw className="h-5 w-5 text-blue-600" />
            <span>Registrar Renovação de Treinamento</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6" id="renewal-modal-description">
          {/* Informações do colaborador */}
          <div className="bg-muted/30 p-4 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Colaborador</span>
            </div>
            <div className="text-sm text-muted-foreground">
              <p><strong>Nome:</strong> {employee?.name}</p>
              <p><strong>Matrícula:</strong> {employee?.matricula}</p>
              {employee?.sector && <p><strong>Setor:</strong> {employee.sector}</p>}
              {employee?.function && <p><strong>Função:</strong> {employee.function}</p>}
            </div>
          </div>

          {/* Treinamentos renováveis */}
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span className="font-medium">Treinamentos Vencidos Disponíveis</span>
            </div>

            {loadingRenewable ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">Carregando treinamentos...</span>
              </div>
            ) : renewableData?.renewableTrainings?.length > 0 ? (
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {renewableData.renewableTrainings.map((training) => {
                  try {
                    return (
                      <RenewableTrainingCard
                        key={training.id}
                        training={training}
                        isSelected={selectedRenewal?.id === training.id}
                        onSelect={handleRenewalSelect}
                      />
                    );
                  } catch (error) {
                    console.error('Erro ao renderizar RenewableTrainingCard:', error);
                    return (
                      <div key={training.id} className="p-4 border border-red-200 bg-red-50 rounded-lg">
                        <p className="text-red-600 text-sm">Erro ao carregar treinamento: {training.trainingName}</p>
                      </div>
                    );
                  }
                })}
              </div>
            ) : (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Nenhum treinamento vencido encontrado para este colaborador.
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Formulário de renovação */}
          {selectedRenewal && (
            <>
              <Separator />
              
              <div>
                <div className="flex items-center space-x-2 mb-4">
                  <FileText className="h-4 w-4 text-blue-600" />
                  <span className="font-medium">Dados da Renovação</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Tipo de treinamento */}
                  <div className="md:col-span-2">
                    <Label htmlFor="trainingId">Tipo de Treinamento *</Label>
                    <Select 
                      value={formData.trainingId} 
                      onValueChange={(value) => handleInputChange('trainingId', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o tipo de treinamento" />
                      </SelectTrigger>
                      <SelectContent>
                        {renewableData?.equivalentTrainings?.map((training) => (
                          <SelectItem key={training.id} value={training.id}>
                            <div className="flex items-center space-x-2">
                              <span>{training.name}</span>
                              <Badge variant="outline" className="text-xs">
                                {training.category}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Data do treinamento */}
                  <div>
                    <Label htmlFor="trainingDate">Data do Treinamento *</Label>
                    <Input
                      id="trainingDate"
                      type="date"
                      value={formData.trainingDate}
                      onChange={(e) => handleInputChange('trainingDate', e.target.value)}
                      max={new Date().toISOString().split('T')[0]}
                    />
                  </div>

                  {/* Validade em meses */}
                  <div>
                    <Label htmlFor="validityMonths">Validade (meses)</Label>
                    <Input
                      id="validityMonths"
                      type="number"
                      min="1"
                      max="120"
                      value={formData.validityMonths}
                      onChange={(e) => handleInputChange('validityMonths', e.target.value)}
                      placeholder="Deixe vazio para usar padrão"
                    />
                  </div>

                  {/* Nome do instrutor */}
                  <div>
                    <Label htmlFor="instructorName">Nome do Instrutor *</Label>
                    <Input
                      id="instructorName"
                      value={formData.instructorName}
                      onChange={(e) => handleInputChange('instructorName', e.target.value)}
                      placeholder="Nome completo do instrutor"
                    />
                  </div>

                  {/* Entidade do instrutor */}
                  <div>
                    <Label htmlFor="instructorEntity">Empresa/Instituição</Label>
                    <Input
                      id="instructorEntity"
                      value={formData.instructorEntity}
                      onChange={(e) => handleInputChange('instructorEntity', e.target.value)}
                      placeholder="Empresa ou instituição do instrutor"
                    />
                  </div>

                  {/* Observações da renovação */}
                  <div className="md:col-span-2">
                    <Label htmlFor="renewalNotes">Observações da Renovação</Label>
                    <Textarea
                      id="renewalNotes"
                      value={formData.renewalNotes}
                      onChange={(e) => handleInputChange('renewalNotes', e.target.value)}
                      placeholder="Motivo da renovação, contexto, etc."
                      rows={2}
                    />
                  </div>

                  {/* Observações gerais */}
                  <div className="md:col-span-2">
                    <Label htmlFor="notes">Observações Gerais</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => handleInputChange('notes', e.target.value)}
                      placeholder="Observações sobre o treinamento"
                      rows={2}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Erros */}
          {errors.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1">
                  {errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading || !selectedRenewal}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Registrando...
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4 mr-2" />
                Registrar Renovação
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TrainingRenewalModal;
