import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, Shield, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import AddEquipmentDialog from './AddEquipmentDialog';
import EditEquipmentConfigDialog from './EditEquipmentConfigDialog';
import DeleteConfirmDialog from '@/components/ui/DeleteConfirmDialog';
import api from '@/services/api';
import { limitDescription } from '@/utils/textUtils';

const FunctionEquipmentsDialog = ({ open, onOpenChange, functionData, onUpdated }) => {
  const [functionEquipments, setFunctionEquipments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [equipmentToDelete, setEquipmentToDelete] = useState(null);
  const { toast } = useToast();

  // Carregar EPIs da função
  const loadFunctionEquipments = async () => {
    if (!functionData?.id) return;

    try {
      setLoading(true);
      const response = await api.get(`/functions/${functionData.id}/equipments`);
      const data = response.data.data?.equipments || {};
      setFunctionEquipments(data);
    } catch (error) {
      console.error('Erro ao carregar EPIs da função:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os EPIs da função",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && functionData) {
      loadFunctionEquipments();
    }
  }, [open, functionData]);

  // Separar EPIs obrigatórios e opcionais
  const mandatoryEquipments = functionEquipments.mandatory || [];
  const optionalEquipments = functionEquipments.optional || [];

  // Abrir dialog para adicionar EPI
  const handleAddEquipment = () => {
    setAddDialogOpen(true);
  };

  // Abrir dialog para editar configuração
  const handleEditEquipment = (equipment) => {
    setSelectedEquipment(equipment);
    setEditDialogOpen(true);
  };

  // Confirmar remoção de EPI
  const handleRemoveEquipment = (equipment) => {
    setEquipmentToDelete(equipment);
    setDeleteDialogOpen(true);
  };

  // Executar remoção
  const confirmRemove = async () => {
    try {
      await api.delete(`/functions/${functionData.id}/equipments/${equipmentToDelete.equipment.id}`);
      toast({
        title: "Sucesso",
        description: "EPI removido da função com sucesso",
      });
      loadFunctionEquipments();
      // Notificar componente pai para recarregar a lista de funções
      if (onUpdated) {
        onUpdated();
      }
    } catch (error) {
      console.error('Erro ao remover EPI:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Não foi possível remover o EPI",
        variant: "destructive",
      });
    } finally {
      setDeleteDialogOpen(false);
      setEquipmentToDelete(null);
    }
  };

  // Callback para atualizar lista após adicionar
  const handleEquipmentAdded = () => {
    loadFunctionEquipments();
    setAddDialogOpen(false);
    // Notificar componente pai para recarregar a lista de funções
    if (onUpdated) {
      onUpdated();
    }
  };

  // Callback para atualizar lista após editar
  const handleEquipmentUpdated = () => {
    loadFunctionEquipments();
    setEditDialogOpen(false);
    // Notificar componente pai para recarregar a lista de funções
    if (onUpdated) {
      onUpdated();
    }
  };

  // Renderizar lista de EPIs
  const renderEquipmentList = (equipments, title, emptyMessage) => (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center">
          <Shield className="mr-2 h-5 w-5" />
          {title}
          <Badge variant="outline" className="ml-2">
            {equipments.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {equipments.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">{emptyMessage}</p>
        ) : (
          <div className="space-y-2">
            {equipments.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{limitDescription(item.equipment.description)}</span>
                    <Badge variant="outline" className="text-xs">
                      CA {item.equipment.ca}
                    </Badge>
                    {item.priority <= 2 && (
                      <Badge variant="secondary" className="text-xs">
                        Prioridade {item.priority}
                      </Badge>
                    )}
                  </div>
                  {item.equipment.protectionType && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {item.equipment.protectionType}
                    </p>
                  )}
                  {item.notes && (
                    <p className="text-xs text-muted-foreground mt-1 italic">
                      {item.notes}
                    </p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEditEquipment(item)}
                  >
                    <Edit className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveEquipment(item)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );

  if (!functionData) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Shield className="mr-2 h-5 w-5" />
              EPIs da Função: {functionData.name}
            </DialogTitle>
            <DialogDescription>
              Gerencie os equipamentos de proteção individual associados a esta função
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {/* Botão para adicionar EPI */}
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-semibold">EPIs Associados</h3>
                <p className="text-sm text-muted-foreground">
                  Total: {mandatoryEquipments.length + optionalEquipments.length} EPIs
                </p>
              </div>
              <Button onClick={handleAddEquipment}>
                <Plus className="mr-2 h-4 w-4" />
                Adicionar EPI
              </Button>
            </div>

            {/* Alerta informativo */}
            <Alert className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                EPIs obrigatórios são essenciais para a função, enquanto opcionais podem ser usados conforme necessário.
              </AlertDescription>
            </Alert>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* EPIs Obrigatórios */}
                {renderEquipmentList(
                  mandatoryEquipments,
                  "EPIs Obrigatórios",
                  "Nenhum EPI obrigatório definido"
                )}

                {/* EPIs Opcionais */}
                {renderEquipmentList(
                  optionalEquipments,
                  "EPIs Opcionais",
                  "Nenhum EPI opcional definido"
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialogs auxiliares */}
      <AddEquipmentDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        functionData={functionData}
        onAdded={handleEquipmentAdded}
      />

      <EditEquipmentConfigDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        functionData={functionData}
        equipmentData={selectedEquipment}
        onUpdated={handleEquipmentUpdated}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Remover EPI da Função"
        description={`Tem certeza que deseja remover o EPI "${equipmentToDelete?.equipment?.description}" desta função?`}
        onConfirm={confirmRemove}
      />
    </>
  );
};

export default FunctionEquipmentsDialog;
