import React, { useState, useEffect } from 'react';
import { X, Building, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { updateAuxiliarUnits } from '@/services/auxiliarService';
import { getAllUnits } from '@/services/unit.service';

const EditAuxiliarModal = ({ open, onClose, auxiliar, onSuccess }) => {
  const [selectedUnitIds, setSelectedUnitIds] = useState([]);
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
    if (open && auxiliar) {
      loadUnits();
      // Set current units
      const currentUnitIds = auxiliar.unitAccesses?.map(access => access.unit?.id).filter(Boolean) || [];
      setSelectedUnitIds(currentUnitIds);
      setErrors({});
    }
  }, [open, auxiliar]);

  const validateForm = () => {
    const newErrors = {};

    if (selectedUnitIds.length === 0) {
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
      await updateAuxiliarUnits(auxiliar.id, selectedUnitIds);
      onSuccess();
    } catch (error) {
      console.error('Erro ao atualizar auxiliar:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível atualizar o auxiliar.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUnitToggle = (unitId, checked) => {
    setSelectedUnitIds(prev => 
      checked 
        ? [...prev, unitId]
        : prev.filter(id => id !== unitId)
    );
    // Clear error when user selects units
    if (errors.unitIds) {
      setErrors(prev => ({ ...prev, unitIds: '' }));
    }
  };

  const getCurrentUnitNames = () => {
    if (!auxiliar?.unitAccesses || auxiliar.unitAccesses.length === 0) {
      return 'Nenhuma unidade';
    }
    return auxiliar.unitAccesses.map(access => access.unit?.name).join(', ');
  };

  if (!open || !auxiliar) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <Card className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Editar Auxiliar
            </CardTitle>
            <CardDescription>
              Altere as unidades que {auxiliar.name} pode acessar
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Informações do Auxiliar */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <h3 className="font-medium">Informações do Auxiliar</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Nome:</span>
                  <p className="font-medium">{auxiliar.name}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Email:</span>
                  <p className="font-medium">{auxiliar.email}</p>
                </div>
                <div className="md:col-span-2">
                  <span className="text-muted-foreground">Unidades atuais:</span>
                  <p className="font-medium">{getCurrentUnitNames()}</p>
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
                        checked={selectedUnitIds.includes(unit.id)}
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

            {/* Resumo das Alterações */}
            {selectedUnitIds.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Resumo das Alterações</h4>
                <p className="text-sm text-blue-700">
                  O auxiliar terá acesso a {selectedUnitIds.length} unidade(s):
                </p>
                <ul className="text-sm text-blue-700 mt-1 ml-4">
                  {units
                    .filter(unit => selectedUnitIds.includes(unit.id))
                    .map(unit => (
                      <li key={unit.id}>• {unit.name} {unit.isMainUnit && '(Matriz)'}</li>
                    ))
                  }
                </ul>
              </div>
            )}

            {/* Botões */}
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading || loadingUnits}>
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Salvando...
                  </>
                ) : (
                  'Salvar Alterações'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default EditAuxiliarModal;
