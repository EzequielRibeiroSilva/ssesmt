import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, Stethoscope, ClipboardList, Plus, Eye, Download, Edit } from "lucide-react";
import { useUnit } from "@/context/UnitContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import pgrService from "@/services/pgr.service";
import CreatePGRModal from "@/components/pgr/CreatePGRModal";
import PGRInfoModal from "@/components/pgr/PGRInfoModal";

const ProgramasSst = () => {
  const [activeTab, setActiveTab] = useState('pgr');
  const [pgrs, setPgrs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [selectedPGRId, setSelectedPGRId] = useState(null);
  const [editingPGR, setEditingPGR] = useState(null); // PGR sendo editado
  const { selectedUnit } = useUnit();
  const { user } = useAuth();
  const { toast } = useToast();

  // Obter ID da empresa
  const getCompanyId = () => {
    console.log('🔍 [DEBUG COMPANY] === VERIFICANDO EMPRESA ===');
    console.log('🔍 [DEBUG COMPANY] user.type:', user?.type);
    console.log('🔍 [DEBUG COMPANY] user.company:', user?.company);
    console.log('🔍 [DEBUG COMPANY] selectedUnit:', selectedUnit);

    // CORREÇÃO TEMPORÁRIA: Forçar empresa correta para usuário apple@gmail.com
    if (user?.email === 'apple@gmail.com') {
      console.log('🔍 [DEBUG COMPANY] CORREÇÃO: Forçando empresa Apple Norte');
      return 'e483ec5c-76f6-4f29-a1ea-fb4c03b823e7';
    }

    // Para usuários common, usar o ID da empresa do usuário
    if (user?.type === 'common' && user?.company?.id) {
      console.log('🔍 [DEBUG COMPANY] Usando company do user:', user.company.id);
      return user.company.id;
    }

    // Para usuários master, usar o companyId da unidade selecionada
    if (selectedUnit?.companyId) {
      console.log('🔍 [DEBUG COMPANY] Usando companyId da unit:', selectedUnit.companyId);
      return selectedUnit.companyId;
    }

    console.log('🔍 [DEBUG COMPANY] Nenhuma empresa encontrada');
    return null;
  };

  // Carregar PGRs da empresa
  const loadPGRs = async () => {
    const companyId = getCompanyId();
    if (!companyId) return;

    try {
      setLoading(true);
      const response = await pgrService.getPGRsByCompany(companyId);
      setPgrs(response.data || []);
    } catch (error) {
      console.error('Erro ao carregar PGRs:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os PGRs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Carregar PGRs quando a empresa mudar
  useEffect(() => {
    loadPGRs();
  }, [user?.company?.id, selectedUnit?.companyId]);

  // Handlers
  const handleCreatePGR = () => {
    setShowCreateModal(true);
  };

  // Handler para sucesso na criação/edição de PGR
  const handlePGRSuccess = () => {
    // Recarregar lista de PGRs em tempo real
    loadPGRs();
    // Limpar estado de edição
    setEditingPGR(null);
  };

  // Handler para fechar modal
  const handleCloseModal = () => {
    setShowCreateModal(false);
    setEditingPGR(null);
  };

  const handleViewDetails = (pgr) => {
    console.log('📋 [PGR] Abrindo modal de informações para PGR:', pgr.id);
    setSelectedPGRId(pgr.id);
    setShowInfoModal(true);
  };

  const handleDownload = async (pgr) => {
    try {
      const response = await pgrService.downloadDocument(pgr.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', pgr.documentoNome || 'documento-pgr.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível fazer o download do documento",
        variant: "destructive",
      });
    }
  };

  const handleEdit = async (pgr) => {
    try {
      setLoading(true);

      // Buscar PGR completo com todas as associações
      const response = await pgrService.getPGRById(pgr.id);

      if (response.success) {
        setEditingPGR(response.data);
        setShowCreateModal(true);

        toast({
          title: "Carregando PGR",
          description: "Dados carregados para edição",
        });
      }
    } catch (error) {
      console.error('Erro ao carregar PGR para edição:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados do PGR",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Função de exclusão removida - mantemos histórico completo de PGRs

  const handlePGRCreated = () => {
    loadPGRs(); // Recarregar lista
    setShowCreateModal(false);
  };

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Programas SST</h1>
          <p className="text-muted-foreground">
            Gestão integrada de PGR, PCMSO e ASO para compliance em Segurança e Saúde do Trabalho
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="pgr">PGR</TabsTrigger>
          <TabsTrigger value="pcmso">PCMSO</TabsTrigger>
        </TabsList>

        {/* Aba PGR */}
        <TabsContent value="pgr" className="space-y-6">
          {/* Header da aba */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-semibold">Programa de Gerenciamento de Riscos</h2>
              <p className="text-sm text-muted-foreground">
                Gerencie os documentos PGR e associe riscos às funções da empresa
              </p>
            </div>
            <Button onClick={handleCreatePGR} className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Novo PGR
            </Button>
          </div>

          {/* Verificar se há empresa selecionada */}
          {!getCompanyId() ? (
            <Card className="border-0 shadow-sm">
              <CardContent className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <FileText className="mx-auto h-12 w-12" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Selecione uma Empresa</h3>
                <p className="text-gray-500">
                  Para gerenciar PGRs, selecione uma empresa na barra lateral.
                </p>
              </CardContent>
            </Card>
          ) : loading ? (
            <Card className="border-0 shadow-sm">
              <CardContent className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <ClipboardList className="mx-auto h-12 w-12 animate-pulse" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Carregando...</h3>
                <p className="text-gray-500">
                  Buscando PGRs da empresa selecionada.
                </p>
              </CardContent>
            </Card>
          ) : (
            /* Tabela de PGRs - Estilo employees */
            <Card className="border-0 shadow-sm">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold text-foreground">Identificador</TableHead>
                        <TableHead className="font-semibold text-foreground">Data de Elaboração</TableHead>
                        <TableHead className="font-semibold text-foreground">Data de Validade</TableHead>
                        <TableHead className="font-semibold text-foreground">Responsável Técnico</TableHead>
                        <TableHead className="font-semibold text-foreground">Status</TableHead>
                        <TableHead className="font-semibold text-foreground">Expostos</TableHead>
                        <TableHead className="w-[120px] font-semibold text-foreground text-center">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pgrs.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="py-12 text-center">
                            <div className="text-muted-foreground mb-4">
                              <FileText className="mx-auto h-12 w-12" />
                            </div>
                            <h3 className="text-lg font-medium text-foreground mb-2">Nenhum PGR Cadastrado</h3>
                            <p className="text-muted-foreground mb-4">
                              Comece criando o primeiro PGR para sua empresa.
                            </p>
                            <Button onClick={handleCreatePGR}>
                              <Plus className="mr-2 h-4 w-4" />
                              Criar Primeiro PGR
                            </Button>
                          </TableCell>
                        </TableRow>
                      ) : (
                        pgrs.map((pgr) => (
                          <TableRow key={pgr.id}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-muted-foreground" />
                                <span className="font-mono text-sm">{pgr.identificador || 'N/A'}</span>
                              </div>
                            </TableCell>
                            <TableCell className="font-medium">
                              {new Date(pgr.dataElaboracao).toLocaleDateString('pt-BR')}
                            </TableCell>
                            <TableCell>
                              {new Date(pgr.dataValidade).toLocaleDateString('pt-BR')}
                            </TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{pgr.responsavelTecnico}</div>
                                <div className="text-xs text-muted-foreground">{pgr.cargoResponsavel}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="default" style={{ backgroundColor: '#1D493C' }} className="hover:opacity-90">
                                Ativo
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <span className="font-medium">{pgr.totalExpostos || 0}</span> colaborador(es)
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center space-x-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleViewDetails(pgr)}
                                  title="Visualizar"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                {pgr.documentoPath && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDownload(pgr)}
                                    title="Download"
                                  >
                                    <Download className="h-4 w-4" />
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(pgr)}
                                  title="Editar"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Aba PCMSO */}
        <TabsContent value="pcmso" className="space-y-6">
          {/* Header da aba */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-semibold">Programa de Controle Médico de Saúde Ocupacional</h2>
              <p className="text-sm text-muted-foreground">
                Gerencie os documentos PCMSO e controle os exames médicos ocupacionais
              </p>
            </div>
          </div>

          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Stethoscope className="h-5 w-5" />
                <span>PCMSO - Programa de Controle Médico de Saúde Ocupacional</span>
              </CardTitle>
              <CardDescription>
                Documentos que estabelecem diretrizes para controle médico e exames ocupacionais dos colaboradores
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Stethoscope className="mx-auto h-12 w-12" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Em Desenvolvimento</h3>
                <p className="text-gray-500">
                  A funcionalidade de PCMSO estará disponível em breve.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modal de Criação de PGR */}
      <CreatePGRModal
        open={showCreateModal}
        onClose={handleCloseModal}
        onSuccess={handlePGRSuccess}
        companyId={getCompanyId()}
        editingPGR={editingPGR}
      />

      {/* Modal de Informações do PGR */}
      <PGRInfoModal
        isOpen={showInfoModal}
        onClose={() => {
          setShowInfoModal(false);
          setSelectedPGRId(null);
        }}
        pgrId={selectedPGRId}
      />
    </div>
  );
};

export default ProgramasSst;
