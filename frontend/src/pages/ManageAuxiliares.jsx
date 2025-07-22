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
  const [modalKey, setModalKey] = useState(0); // Para forçar re-render do modal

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
    console.log('🎯 [MANAGE] handleAuxiliarCreated chamado');

    // Fechar modal e forçar re-render
    console.log('🔒 [MANAGE] Fechando modal...');
    setShowCreateModal(false);
    setModalKey(prev => prev + 1);
    console.log('🔄 [MANAGE] Modal key incrementada');

    // Recarregar lista após um pequeno delay
    console.log('⏰ [MANAGE] Agendando reload da lista...');
    setTimeout(() => {
      console.log('📋 [MANAGE] Executando reload da lista...');
      loadAuxiliares();
    }, 100);

    console.log('✅ [MANAGE] handleAuxiliarCreated concluído');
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
                  Gerenciar Auxiliares
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  Crie e gerencie auxiliares para ajudar nas atividades de EPI
                </p>
              </div>
            </div>
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="w-full lg:w-auto font-medium"
          >
            <Plus className="mr-2 h-4 w-4" />
            Novo Auxiliar
          </Button>
        </div>
      </div>

      {/* Desktop Table */}
      <Card className="hidden lg:block border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-3 text-xl font-semibold">
            <div className="p-2 rounded-lg bg-primary/10">
              <Users className="h-6 w-6 text-primary" />
            </div>
            Auxiliares Cadastrados
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Lista de auxiliares criados por você
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto"></div>
                <p className="mt-4 text-sm font-medium text-muted-foreground">Carregando auxiliares...</p>
              </div>
            </div>
          ) : auxiliares.length === 0 ? (
            <div className="text-center py-12">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                <Users className="h-12 w-12 text-primary/60" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Nenhum auxiliar cadastrado</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Comece criando seu primeiro auxiliar para delegar atividades de EPI.
              </p>
              <div className="mt-6">
                <Button onClick={() => setShowCreateModal(true)} className="font-medium">
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Primeiro Auxiliar
                </Button>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50">
                  <TableHead className="font-semibold text-foreground">Nome</TableHead>
                  <TableHead className="font-semibold text-foreground">Email</TableHead>
                  <TableHead className="font-semibold text-foreground">Unidades</TableHead>
                  <TableHead className="font-semibold text-foreground">Status</TableHead>
                  <TableHead className="font-semibold text-foreground">Criado em</TableHead>
                  <TableHead className="w-[120px] font-semibold text-foreground">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auxiliares.map((auxiliar) => (
                  <TableRow key={auxiliar.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-semibold text-foreground">{auxiliar.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {auxiliar.email}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-foreground">
                      {getUnitNames(auxiliar.unitAccesses)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={auxiliar.isActive ? "default" : "secondary"}
                        className="font-medium"
                      >
                        {auxiliar.isActive ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm font-mono text-muted-foreground">
                      {formatDate(auxiliar.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditAuxiliar(auxiliar)}
                          className="font-medium"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleStatus(auxiliar.id, auxiliar.isActive)}
                          disabled={actionLoading[auxiliar.id]}
                          className="font-medium"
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
                <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                  <Users className="h-12 w-12 text-primary/60" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">Nenhum auxiliar cadastrado</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Comece criando seu primeiro auxiliar para delegar atividades de EPI.
                </p>
                <Button
                  onClick={() => setShowCreateModal(true)}
                  className="mt-6 w-full font-medium"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Primeiro Auxiliar
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {auxiliares.map((auxiliar) => (
              <Card key={auxiliar.id} className="border-0 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="space-y-4">
                    {/* Header with Name and Status */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-lg truncate text-foreground">
                          {auxiliar.name}
                        </h3>
                        <p className="text-sm text-muted-foreground truncate mt-1">
                          {auxiliar.email}
                        </p>
                      </div>
                      <Badge
                        variant={auxiliar.isActive ? "default" : "secondary"}
                        className="ml-3 font-medium"
                      >
                        {auxiliar.isActive ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>

                    {/* Details */}
                    <div className="space-y-3">
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide font-medium">Unidades</p>
                        <p className="text-sm font-semibold text-foreground mt-1">
                          {getUnitNames(auxiliar.unitAccesses)}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide font-medium">Criado em</p>
                        <p className="text-sm font-semibold font-mono text-foreground mt-1">
                          {formatDate(auxiliar.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-4 border-t border-border/50 flex space-x-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditAuxiliar(auxiliar)}
                        className="flex-1 font-medium"
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleStatus(auxiliar.id, auxiliar.isActive)}
                        disabled={actionLoading[auxiliar.id]}
                        className="flex-1 font-medium"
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
        key={modalKey}
        open={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setModalKey(prev => prev + 1);
        }}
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
