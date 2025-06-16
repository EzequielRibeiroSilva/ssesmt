import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Users, Shield, Building2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';

// Componentes de Funções
import FunctionDialog from '@/components/functions/FunctionDialog';
import FunctionEquipmentsDialog from '@/components/functions/FunctionEquipmentsDialog';

// Componentes de Setores
import SectorDialog from '@/components/sectors/SectorDialog';

// Componente de confirmação de exclusão
import DeleteConfirmDialog from '@/components/ui/DeleteConfirmDialog';

// Services
import api from '@/services/api';
import sectorService from '@/services/sector.service';

const SectorsAndFunctions = () => {
  // Estados para Setores
  const [sectors, setSectors] = useState([]);
  const [sectorsLoading, setSectorsLoading] = useState(true);
  const [sectorsSearchTerm, setSectorsSearchTerm] = useState('');
  const [selectedSector, setSelectedSector] = useState(null);
  const [sectorDialogOpen, setSectorDialogOpen] = useState(false);
  const [sectorDeleteDialogOpen, setSectorDeleteDialogOpen] = useState(false);
  const [sectorToDelete, setSectorToDelete] = useState(null);

  // Estados para Funções
  const [functions, setFunctions] = useState([]);
  const [functionsLoading, setFunctionsLoading] = useState(true);
  const [functionsSearchTerm, setFunctionsSearchTerm] = useState('');
  const [selectedFunction, setSelectedFunction] = useState(null);
  const [functionDialogOpen, setFunctionDialogOpen] = useState(false);
  const [equipmentsDialogOpen, setEquipmentsDialogOpen] = useState(false);
  const [functionDeleteDialogOpen, setFunctionDeleteDialogOpen] = useState(false);
  const [functionToDelete, setFunctionToDelete] = useState(null);

  // Estado da aba ativa
  const [activeTab, setActiveTab] = useState('sectors');

  const { toast } = useToast();

  // Carregar setores
  const loadSectors = async () => {
    try {
      setSectorsLoading(true);
      const response = await sectorService.getAllSectors();
      setSectors(response.data || []);
    } catch (error) {
      console.error('Erro ao carregar setores:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os setores",
        variant: "destructive",
      });
    } finally {
      setSectorsLoading(false);
    }
  };

  // Carregar funções
  const loadFunctions = async () => {
    try {
      setFunctionsLoading(true);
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
      setFunctionsLoading(false);
    }
  };

  useEffect(() => {
    loadSectors();
    loadFunctions();
  }, []);

  // Filtrar setores
  const filteredSectors = sectors.filter(sector =>
    sector.name.toLowerCase().includes(sectorsSearchTerm.toLowerCase()) ||
    sector.description?.toLowerCase().includes(sectorsSearchTerm.toLowerCase())
  );

  // Filtrar funções
  const filteredFunctions = functions.filter(func =>
    func.name.toLowerCase().includes(functionsSearchTerm.toLowerCase()) ||
    func.description?.toLowerCase().includes(functionsSearchTerm.toLowerCase())
  );

  // Handlers para Setores
  const handleCreateSector = () => {
    setSelectedSector(null);
    setSectorDialogOpen(true);
  };

  const handleEditSector = (sector) => {
    setSelectedSector(sector);
    setSectorDialogOpen(true);
  };

  const handleDeleteSector = (sector) => {
    setSectorToDelete(sector);
    setSectorDeleteDialogOpen(true);
  };

  const confirmDeleteSector = async () => {
    try {
      await sectorService.deleteSector(sectorToDelete.id);
      toast({
        title: "Sucesso",
        description: "Setor excluído com sucesso",
      });
      loadSectors();
    } catch (error) {
      console.error('Erro ao excluir setor:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Não foi possível excluir o setor",
        variant: "destructive",
      });
    } finally {
      setSectorDeleteDialogOpen(false);
      setSectorToDelete(null);
    }
  };

  const handleSectorSaved = () => {
    loadSectors();
    setSectorDialogOpen(false);
  };

  // Handlers para Funções
  const handleCreateFunction = () => {
    setSelectedFunction(null);
    setFunctionDialogOpen(true);
  };

  const handleEditFunction = (func) => {
    setSelectedFunction(func);
    setFunctionDialogOpen(true);
  };

  const handleManageEquipments = (func) => {
    setSelectedFunction(func);
    setEquipmentsDialogOpen(true);
  };

  const handleDeleteFunction = (func) => {
    setFunctionToDelete(func);
    setFunctionDeleteDialogOpen(true);
  };

  const confirmDeleteFunction = async () => {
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
      setFunctionDeleteDialogOpen(false);
      setFunctionToDelete(null);
    }
  };

  const handleFunctionSaved = () => {
    loadFunctions();
    setFunctionDialogOpen(false);
  };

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

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Setores & Funções</h1>
          <p className="text-muted-foreground">
            Gerencie os setores da empresa e as funções com seus EPIs associados
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="sectors">Setores</TabsTrigger>
          <TabsTrigger value="functions">Funções</TabsTrigger>
        </TabsList>

        {/* Aba de Setores */}
        <TabsContent value="sectors" className="space-y-6">
          {/* Header da aba */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-semibold">Setores</h2>
              <p className="text-sm text-muted-foreground">
                Organize os colaboradores por setores da empresa
              </p>
            </div>
            <Button onClick={handleCreateSector} className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Novo Setor
            </Button>
          </div>

          {/* Barra de pesquisa */}
          <div className="flex items-center space-x-2">
            <div className="flex-1 max-w-sm">
              <Input
                placeholder="Pesquisar setores..."
                value={sectorsSearchTerm}
                onChange={(e) => setSectorsSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Alerta informativo */}
          <Alert>
            <Building2 className="h-4 w-4" />
            <AlertDescription>
              Os setores facilitam o cadastro de colaboradores, evitando a digitação manual 
              e organizando melhor a estrutura da empresa.
            </AlertDescription>
          </Alert>

          {/* Lista de setores */}
          {sectorsLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Carregando setores...</p>
              </div>
            </div>
          ) : filteredSectors.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {sectorsSearchTerm ? 'Nenhum setor encontrado' : 'Nenhum setor cadastrado'}
                </h3>
                <p className="text-muted-foreground text-center mb-4">
                  {sectorsSearchTerm 
                    ? 'Tente ajustar os termos de pesquisa'
                    : 'Comece criando seu primeiro setor para organizar os colaboradores'
                  }
                </p>
                {!sectorsSearchTerm && (
                  <Button onClick={handleCreateSector}>
                    <Plus className="mr-2 h-4 w-4" />
                    Criar Primeiro Setor
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredSectors.map((sector) => (
                <Card key={sector.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{sector.name}</CardTitle>
                        <CardDescription className="mt-1">
                          {sector.description || 'Sem descrição'}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center text-sm text-muted-foreground mb-4">
                      <Users className="mr-1 h-4 w-4" />
                      {sector.employeeCount || 0} colaborador(es)
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditSector(sector)}
                        className="flex-1"
                      >
                        <Edit className="mr-1 h-3 w-3" />
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteSector(sector)}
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
        </TabsContent>

        {/* Aba de Funções */}
        <TabsContent value="functions" className="space-y-6">
          {/* Header da aba */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-semibold">Funções</h2>
              <p className="text-sm text-muted-foreground">
                Gerencie as funções e seus EPIs associados
              </p>
            </div>
            <Button onClick={handleCreateFunction} className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Nova Função
            </Button>
          </div>

          {/* Barra de pesquisa */}
          <div className="flex items-center space-x-2">
            <div className="flex-1 max-w-sm">
              <Input
                placeholder="Pesquisar funções..."
                value={functionsSearchTerm}
                onChange={(e) => setFunctionsSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Alerta informativo */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              As funções permitem filtrar automaticamente os EPIs disponíveis durante a entrega,
              mostrando apenas os equipamentos relevantes para cada colaborador.
            </AlertDescription>
          </Alert>

          {/* Lista de funções */}
          {functionsLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Carregando funções...</p>
              </div>
            </div>
          ) : filteredFunctions.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Shield className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {functionsSearchTerm ? 'Nenhuma função encontrada' : 'Nenhuma função cadastrada'}
                </h3>
                <p className="text-muted-foreground text-center mb-4">
                  {functionsSearchTerm
                    ? 'Tente ajustar os termos de pesquisa'
                    : 'Comece criando sua primeira função para organizar os EPIs por categoria'
                  }
                </p>
                {!functionsSearchTerm && (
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
        </TabsContent>
      </Tabs>

      {/* Dialogs para Setores */}
      <SectorDialog
        open={sectorDialogOpen}
        onOpenChange={setSectorDialogOpen}
        sectorData={selectedSector}
        onSaved={handleSectorSaved}
      />

      <DeleteConfirmDialog
        open={sectorDeleteDialogOpen}
        onOpenChange={setSectorDeleteDialogOpen}
        title="Excluir Setor"
        description={`Tem certeza que deseja excluir o setor "${sectorToDelete?.name}"? Esta ação não pode ser desfeita.`}
        onConfirm={confirmDeleteSector}
      />

      {/* Dialogs para Funções */}
      <FunctionDialog
        open={functionDialogOpen}
        onOpenChange={setFunctionDialogOpen}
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
        open={functionDeleteDialogOpen}
        onOpenChange={setFunctionDeleteDialogOpen}
        title="Excluir Função"
        description={`Tem certeza que deseja excluir a função "${functionToDelete?.name}"? Esta ação não pode ser desfeita.`}
        onConfirm={confirmDeleteFunction}
      />
    </div>
  );
};

export default SectorsAndFunctions;
