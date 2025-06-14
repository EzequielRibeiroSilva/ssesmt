import React, { useState, useEffect } from 'react';
import { Plus, Users, Edit, Power, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useUnit } from '@/context/UnitContext';
import CreateAuxiliarModal from '@/components/auxiliares/CreateAuxiliarModal';
import EditAuxiliarModal from '@/components/auxiliares/EditAuxiliarModal';
import { getAllAuxiliares, toggleAuxiliarStatus } from '@/services/auxiliarService';

const ManageAuxiliares = () => {
  const [auxiliares, setAuxiliares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAuxiliar, setSelectedAuxiliar] = useState(null);
  const [actionLoading, setActionLoading] = useState({});

  const { user } = useAuth();
  const { selectedUnit } = useUnit();
  const { toast } = useToast();

  // Verificar se usuário pode gerenciar auxiliares
  if (user?.type !== 'common') {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Acesso Negado</h3>
              <p className="mt-1 text-sm text-gray-500">
                Apenas técnicos podem gerenciar auxiliares.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const loadAuxiliares = async () => {
    try {
      setLoading(true);
      const data = await getAllAuxiliares();
      setAuxiliares(data);
    } catch (error) {
      console.error('Erro ao carregar auxiliares:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar a lista de auxiliares.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (auxiliarId, currentStatus) => {
    try {
      setActionLoading(prev => ({ ...prev, [auxiliarId]: true }));
      
      await toggleAuxiliarStatus(auxiliarId);
      
      // Atualizar lista local
      setAuxiliares(prev => prev.map(aux => 
        aux.id === auxiliarId 
          ? { ...aux, isActive: !currentStatus }
          : aux
      ));

      toast({
        title: "Sucesso",
        description: `Auxiliar ${!currentStatus ? 'ativado' : 'desativado'} com sucesso.`,
      });
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      toast({
        title: "Erro",
        description: "Não foi possível alterar o status do auxiliar.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(prev => ({ ...prev, [auxiliarId]: false }));
    }
  };

  const handleEditAuxiliar = (auxiliar) => {
    setSelectedAuxiliar(auxiliar);
    setShowEditModal(true);
  };

  const handleAuxiliarCreated = () => {
    setShowCreateModal(false);
    loadAuxiliares();
    toast({
      title: "Sucesso",
      description: "Auxiliar criado com sucesso.",
    });
  };

  const handleAuxiliarUpdated = () => {
    setShowEditModal(false);
    setSelectedAuxiliar(null);
    loadAuxiliares();
    toast({
      title: "Sucesso",
      description: "Auxiliar atualizado com sucesso.",
    });
  };

  useEffect(() => {
    loadAuxiliares();
  }, []);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const getUnitNames = (unitAccesses) => {
    if (!unitAccesses || unitAccesses.length === 0) return 'Nenhuma unidade';
    return unitAccesses.map(access => access.unit?.name).join(', ');
  };

  return (
    <div className="space-y-6">
      {/* Header - Mobile Optimized */}
      <div className="space-y-4 lg:space-y-0">
        <div className="flex flex-col space-y-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h1 className="text-xl lg:text-3xl font-bold tracking-tight">Gerenciar Auxiliares</h1>
            <p className="text-sm lg:text-base text-muted-foreground">
              Crie e gerencie auxiliares para ajudar nas atividades de EPI
            </p>
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="w-full lg:w-auto"
          >
            <Plus className="mr-2 h-4 w-4" />
            Novo Auxiliar
          </Button>
        </div>
      </div>

      {/* Desktop Table */}
      <Card className="hidden lg:block">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Auxiliares Cadastrados
          </CardTitle>
          <CardDescription>
            Lista de auxiliares criados por você
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-sm text-muted-foreground">Carregando auxiliares...</p>
              </div>
            </div>
          ) : auxiliares.length === 0 ? (
            <div className="text-center py-8">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhum auxiliar cadastrado</h3>
              <p className="mt-1 text-sm text-gray-500">
                Comece criando seu primeiro auxiliar para delegar atividades de EPI.
              </p>
              <div className="mt-6">
                <Button onClick={() => setShowCreateModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Primeiro Auxiliar
                </Button>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Unidades</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead className="w-[120px]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auxiliares.map((auxiliar) => (
                  <TableRow key={auxiliar.id}>
                    <TableCell className="font-medium">{auxiliar.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {auxiliar.email}
                    </TableCell>
                    <TableCell className="text-sm">
                      {getUnitNames(auxiliar.unitAccesses)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={auxiliar.isActive ? "default" : "secondary"}>
                        {auxiliar.isActive ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(auxiliar.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditAuxiliar(auxiliar)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleStatus(auxiliar.id, auxiliar.isActive)}
                          disabled={actionLoading[auxiliar.id]}
                        >
                          {auxiliar.isActive ? (
                            <PowerOff className="h-4 w-4" />
                          ) : (
                            <Power className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Mobile Cards */}
      <div className="lg:hidden space-y-4">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="h-5 w-5" />
              Auxiliares Cadastrados
            </CardTitle>
            <CardDescription>
              Lista de auxiliares criados por você
            </CardDescription>
          </CardHeader>
        </Card>

        {loading ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2 text-sm text-muted-foreground">Carregando auxiliares...</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : auxiliares.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-8">
              <div className="text-center">
                <Users className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-4 text-lg font-medium text-gray-900">Nenhum auxiliar cadastrado</h3>
                <p className="mt-2 text-sm text-gray-500">
                  Comece criando seu primeiro auxiliar para delegar atividades de EPI.
                </p>
                <Button
                  onClick={() => setShowCreateModal(true)}
                  className="mt-6 w-full"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Primeiro Auxiliar
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {auxiliares.map((auxiliar) => (
              <Card key={auxiliar.id} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {/* Header with Name and Status */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base truncate">
                          {auxiliar.name}
                        </h3>
                        <p className="text-sm text-muted-foreground truncate">
                          {auxiliar.email}
                        </p>
                      </div>
                      <Badge
                        variant={auxiliar.isActive ? "default" : "secondary"}
                        className="ml-2"
                      >
                        {auxiliar.isActive ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>

                    {/* Details */}
                    <div className="space-y-2">
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide">Unidades</p>
                        <p className="text-sm font-medium">
                          {getUnitNames(auxiliar.unitAccesses)}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide">Criado em</p>
                        <p className="text-sm font-medium font-mono">
                          {formatDate(auxiliar.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-3 border-t flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditAuxiliar(auxiliar)}
                        className="flex-1"
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleStatus(auxiliar.id, auxiliar.isActive)}
                        disabled={actionLoading[auxiliar.id]}
                        className="flex-1"
                      >
                        {auxiliar.isActive ? (
                          <>
                            <PowerOff className="h-4 w-4 mr-2" />
                            Desativar
                          </>
                        ) : (
                          <>
                            <Power className="h-4 w-4 mr-2" />
                            Ativar
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Modais */}
      <CreateAuxiliarModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleAuxiliarCreated}
      />

      {selectedAuxiliar && (
        <EditAuxiliarModal
          open={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setSelectedAuxiliar(null);
          }}
          auxiliar={selectedAuxiliar}
          onSuccess={handleAuxiliarUpdated}
        />
      )}
    </div>
  );
};

export default ManageAuxiliares;
