import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Users, Shield, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import FunctionDialog from '@/components/functions/FunctionDialog';
import FunctionEquipmentsDialog from '@/components/functions/FunctionEquipmentsDialog';
import DeleteConfirmDialog from '@/components/ui/DeleteConfirmDialog';
import api from '@/services/api';

const Functions = () => {
  const [functions, setFunctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFunction, setSelectedFunction] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [equipmentsDialogOpen, setEquipmentsDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [functionToDelete, setFunctionToDelete] = useState(null);
  const { toast } = useToast();

  // Carregar funções
  const loadFunctions = async () => {
    try {
      setLoading(true);
      const response = await api.get('/functions');
      setFunctions(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar funções:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as funções",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFunctions();
  }, []);

  // Filtrar funções
  const filteredFunctions = functions.filter(func =>
    func.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    func.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Abrir dialog para criar nova função
  const handleCreateFunction = () => {
    setSelectedFunction(null);
    setDialogOpen(true);
  };

  // Abrir dialog para editar função
  const handleEditFunction = (func) => {
    setSelectedFunction(func);
    setDialogOpen(true);
  };

  // Abrir dialog para gerenciar EPIs
  const handleManageEquipments = (func) => {
    setSelectedFunction(func);
    setEquipmentsDialogOpen(true);
  };

  // Confirmar exclusão
  const handleDeleteFunction = (func) => {
    setFunctionToDelete(func);
    setDeleteDialogOpen(true);
  };

  // Executar exclusão
  const confirmDelete = async () => {
    try {
      await api.delete(`/functions/${functionToDelete.id}`);
      toast({
        title: "Sucesso",
        description: "Função excluída com sucesso",
      });
      loadFunctions();
    } catch (error) {
      console.error('Erro ao excluir função:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Não foi possível excluir a função",
        variant: "destructive",
      });
    } finally {
      setDeleteDialogOpen(false);
      setFunctionToDelete(null);
    }
  };

  // Callback para atualizar lista após salvar
  const handleFunctionSaved = () => {
    loadFunctions();
    setDialogOpen(false);
  };

  // Callback para atualizar lista após gerenciar EPIs
  const handleEquipmentsUpdated = () => {
    loadFunctions();
    setEquipmentsDialogOpen(false);
  };

  // Obter cor do badge baseado no nível de risco
  const getRiskBadgeVariant = (riskLevel) => {
    switch (riskLevel) {
      case 'baixo': return 'default';
      case 'médio': return 'secondary';
      case 'alto': return 'destructive';
      default: return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando funções...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Funções</h1>
          <p className="text-muted-foreground">
            Gerencie as funções e seus EPIs associados
          </p>
        </div>
        <Button onClick={handleCreateFunction} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Nova Função
        </Button>
      </div>

      {/* Barra de pesquisa */}
      <div className="flex items-center space-x-2 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar funções..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      {/* Alerta informativo */}
      <Alert className="mb-6">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          As funções permitem filtrar automaticamente os EPIs disponíveis durante a entrega, 
          mostrando apenas os equipamentos relevantes para cada colaborador.
        </AlertDescription>
      </Alert>

      {/* Lista de funções */}
      {filteredFunctions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Shield className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {searchTerm ? 'Nenhuma função encontrada' : 'Nenhuma função cadastrada'}
            </h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm 
                ? 'Tente ajustar os termos de pesquisa'
                : 'Comece criando sua primeira função para organizar os EPIs por categoria'
              }
            </p>
            {!searchTerm && (
              <Button onClick={handleCreateFunction}>
                <Plus className="mr-2 h-4 w-4" />
                Criar Primeira Função
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredFunctions.map((func) => (
            <Card key={func.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{func.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {func.description || 'Sem descrição'}
                    </CardDescription>
                  </div>
                  <Badge variant={getRiskBadgeVariant(func.riskLevel)}>
                    {func.riskLevel}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                  <div className="flex items-center">
                    <Users className="mr-1 h-4 w-4" />
                    {func.employeeCount || 0} colaborador(es)
                  </div>
                  <div className="flex items-center">
                    <Shield className="mr-1 h-4 w-4" />
                    {func.equipmentCount || 0} EPI(s)
                  </div>
                </div>
                
                {func.mandatoryCount > 0 && (
                  <div className="text-xs text-muted-foreground mb-4">
                    {func.mandatoryCount} obrigatório(s)
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditFunction(func)}
                    className="flex-1"
                  >
                    <Edit className="mr-1 h-3 w-3" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleManageEquipments(func)}
                    className="flex-1"
                  >
                    <Shield className="mr-1 h-3 w-3" />
                    EPIs
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteFunction(func)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialogs */}
      <FunctionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        functionData={selectedFunction}
        onSaved={handleFunctionSaved}
      />

      <FunctionEquipmentsDialog
        open={equipmentsDialogOpen}
        onOpenChange={setEquipmentsDialogOpen}
        functionData={selectedFunction}
        onUpdated={handleEquipmentsUpdated}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Excluir Função"
        description={`Tem certeza que deseja excluir a função "${functionToDelete?.name}"? Esta ação não pode ser desfeita.`}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

export default Functions;
