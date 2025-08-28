import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Users, Shield, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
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
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();
  const { selectedUnit } = useUnit();

  // Carregar funções com proteção contra múltiplas chamadas
  const loadFunctions = async (forceRefresh = false) => {
    // Evitar múltiplas chamadas simultâneas
    if (loading || isRefreshing) {
      console.log('⚠️ Carregamento já em andamento, ignorando nova chamada');
      return;
    }

    try {
      if (forceRefresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }

      // 🔥 CORREÇÃO CRÍTICA: Adicionar unitId para filtrar por unidade
      const unitId = selectedUnit?.id;
      let url = '/functions';

      // Construir URL com parâmetros
      const params = [];
      if (unitId) params.push(`unitId=${unitId}`);
      if (forceRefresh) params.push(`t=${Date.now()}`);

      if (params.length > 0) {
        url += `?${params.join('&')}`;
      }

      console.log(`📡 Carregando funções... ${forceRefresh ? '(forçado)' : ''}`, {
        unitId: unitId,
        url: url
      });

      const response = await api.get(url);

      const functionsData = response.data.data || [];
      setFunctions(functionsData);
      setLastUpdate(new Date());

      console.log(`✅ ${functionsData.length} funções carregadas com sucesso`);

      if (forceRefresh) {
        toast({
          title: "Atualizado",
          description: "Dados das funções atualizados com sucesso",
        });
      }
    } catch (error) {
      console.error('❌ Erro ao carregar funções:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as funções",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadFunctions();
  }, []);

  // Auto-refresh quando a página ganha foco (com debounce para evitar loops)
  useEffect(() => {
    let timeoutId;

    const handleFocus = () => {
      // Limpar timeout anterior se existir
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      // Debounce de 1 segundo para evitar múltiplas chamadas
      timeoutId = setTimeout(() => {
        console.log('🔄 Página ganhou foco, atualizando dados...');
        loadFunctions(true);
      }, 1000);
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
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
      loadFunctions(true); // Forçar refresh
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
    loadFunctions(true); // Forçar refresh
    setDialogOpen(false);
  };

  // Callback para atualizar lista após gerenciar EPIs
  const handleEquipmentsUpdated = () => {
    loadFunctions(true); // Forçar refresh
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

  // Obter texto do nível de risco
  const getRiskLevelText = (riskLevel) => {
    if (!riskLevel || riskLevel === 'nao_especificado') {
      return 'Não especificado';
    }
    return riskLevel;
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
    <div className="space-y-8">
      {/* Header - Design Minimalista */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Funções
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {functions.length} {functions.length === 1 ? 'função cadastrada' : 'funções cadastradas'}
                  {lastUpdate && (
                    <span className="text-xs text-muted-foreground ml-2">
                      • Atualizado às {lastUpdate.toLocaleTimeString()}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Gerencie as funções e seus EPIs associados
            </p>
          </div>

          <div className="flex gap-2 w-full lg:w-auto">
            <Button
              onClick={() => loadFunctions(true)}
              variant="outline"
              className="font-medium"
              disabled={loading || isRefreshing}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${(loading || isRefreshing) ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Atualizando...' : 'Atualizar'}
            </Button>
            <Button onClick={handleCreateFunction} className="font-medium">
              <Plus className="mr-2 h-4 w-4" />
              Nova Função
            </Button>
          </div>
        </div>

        {/* Barra de pesquisa */}
        <div className="w-full max-w-md">
          <Input
            placeholder="Pesquisar funções..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
      </div>

      {/* Alerta informativo */}
      <Alert className="border-0 bg-primary/5">
        <AlertCircle className="h-4 w-4 text-primary" />
        <AlertDescription className="text-muted-foreground">
          As funções permitem filtrar automaticamente os EPIs disponíveis durante a entrega,
          mostrando apenas os equipamentos relevantes para cada colaborador.
        </AlertDescription>
      </Alert>

      {/* Lista de funções */}
      {filteredFunctions.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="p-4 rounded-full bg-primary/10 w-fit mb-4">
              <Shield className="h-12 w-12 text-primary/60" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {searchTerm ? 'Nenhuma função encontrada' : 'Nenhuma função cadastrada'}
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                {searchTerm
                  ? 'Tente ajustar os termos de pesquisa'
                  : 'Comece criando sua primeira função para organizar os EPIs por categoria'
                }
              </p>
              {!searchTerm && (
                <Button onClick={handleCreateFunction} className="font-medium">
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Primeira Função
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredFunctions.map((func) => (
            <Card key={func.id} className="border-0 shadow-sm hover:shadow-md transition-all duration-200">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold text-foreground">{func.name}</CardTitle>
                    <CardDescription className="mt-1 text-muted-foreground">
                      {func.description || 'Sem descrição'}
                    </CardDescription>
                  </div>
                  <Badge variant={getRiskBadgeVariant(func.riskLevel)} className="font-medium">
                    {getRiskLevelText(func.riskLevel)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 rounded-md bg-primary/10">
                      <Users className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span className="font-medium text-foreground">
                      {func.employeeCount || 0} colaborador{func.employeeCount !== 1 ? 'es' : ''}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 rounded-md bg-primary/10">
                      <Shield className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span className="font-medium text-foreground">
                      {func.equipmentCount || 0} EPI{func.equipmentCount !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                {func.mandatoryCount > 0 && (
                  <div className="text-xs text-muted-foreground bg-muted/30 px-2 py-1 rounded-md">
                    {func.mandatoryCount} obrigatório{func.mandatoryCount !== 1 ? 's' : ''}
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditFunction(func)}
                    className="flex-1 font-medium"
                  >
                    <Edit className="mr-1 h-3 w-3" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleManageEquipments(func)}
                    className="flex-1 font-medium"
                  >
                    <Shield className="mr-1 h-3 w-3" />
                    EPIs
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteFunction(func)}
                    className="text-destructive hover:text-destructive font-medium"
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
