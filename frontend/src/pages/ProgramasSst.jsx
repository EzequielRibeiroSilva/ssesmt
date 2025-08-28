import { useState, useEffect, useMemo, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, Stethoscope, ClipboardList, Plus, Eye, Download, Edit } from "lucide-react";
import { useUnit } from "@/context/UnitContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import pgrService from "@/services/pgr.service";
import pcmsoService from "@/services/pcmso.service";
import CreatePGRModal from "@/components/pgr/CreatePGRModal";
import PGRInfoModal from "@/components/pgr/PGRInfoModal";
import CreatePCMSOModal from "@/components/pcmso/CreatePCMSOModal";
import ViewPCMSOModal from "@/components/pcmso/ViewPCMSOModal";

const ProgramasSst = () => {
  const [pgrs, setPgrs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [selectedPGRId, setSelectedPGRId] = useState(null);
  const [editingPGR, setEditingPGR] = useState(null); // PGR sendo editado

  // Estados para PCMSO
  const [showCreatePCMSOModal, setShowCreatePCMSOModal] = useState(false);
  const [showViewPCMSOModal, setShowViewPCMSOModal] = useState(false);
  const [selectedPGRForPCMSO, setSelectedPGRForPCMSO] = useState(null);
  const [selectedPCMSOId, setSelectedPCMSOId] = useState(null);

  const { selectedUnit } = useUnit();
  const { user } = useAuth();
  const { toast } = useToast();

  // Obter ID da empresa (memoizado para evitar re-renderizações)
  const getCompanyId = useMemo(() => {
    // 🔍 AUDITORIA LOG 1: Determinação do Company ID
    console.log('🔍 [AUDIT] Determinando Company ID:', {
      userEmail: user?.email,
      userType: user?.type,
      userCompanyId: user?.company?.id,
      selectedUnitId: selectedUnit?.id,
      selectedUnitCompanyId: selectedUnit?.CompanyId,
      selectedUnitName: selectedUnit?.name,
      hasValidSelectedUnit: !!(selectedUnit?.id && selectedUnit?.CompanyId)
    });

    // 🔧 CORREÇÃO CRÍTICA: Verificar se há unidade selecionada válida primeiro
    const hasValidSelectedUnit = selectedUnit?.id && selectedUnit?.CompanyId;

    // Para usuários common, usar o CompanyId da unidade selecionada se disponível e válida
    if (user?.type === 'common' && hasValidSelectedUnit) {
      console.log('🔍 [AUDIT] Usuário common - usando Company ID da unidade selecionada:', selectedUnit.CompanyId);
      return selectedUnit.CompanyId;
    }

    // Para usuários master, usar o CompanyId da unidade selecionada se disponível e válida
    if (user?.type === 'master' && hasValidSelectedUnit) {
      console.log('🔍 [AUDIT] Usuário master - usando Company ID da unidade selecionada:', selectedUnit.CompanyId);
      return selectedUnit.CompanyId;
    }

    // Fallback: usar o ID da empresa do usuário apenas se não há unidade selecionada
    if (user?.company?.id) {
      console.log('🔍 [AUDIT] FALLBACK - usando Company ID do usuário:', user.company.id);
      return user.company.id;
    }

    console.log('🔍 [AUDIT] ERRO - Nenhum Company ID encontrado');
    return null;
  }, [user?.email, user?.type, user?.company?.id, selectedUnit?.CompanyId, selectedUnit?.id]);

  // Carregar PGRs da unidade selecionada (memoizado para evitar re-criações)
  const loadPGRs = useCallback(async () => {
    // 🔍 AUDITORIA LOG 2: Carregamento de PGRs
    console.log('🔍 [AUDIT] Iniciando carregamento de PGRs:', {
      selectedUnitId: selectedUnit?.id,
      selectedUnitName: selectedUnit?.name,
      selectedUnitIdType: typeof selectedUnit?.id,
      fallbackCompanyId: getCompanyId,
      fallbackCompanyIdType: typeof getCompanyId,
      hasValidSelectedUnit: !!(selectedUnit?.id && selectedUnit?.CompanyId),
      timestamp: new Date().toISOString()
    });

    // 🔧 GUARD CLAUSE: Validação rigorosa de parâmetros
    const unitId = selectedUnit?.id;
    const companyId = getCompanyId;

    const isValidUnitId = unitId && unitId !== 'undefined' && unitId !== 'null' && typeof unitId === 'string';
    const isValidCompanyId = companyId && companyId !== 'undefined' && companyId !== 'null' && typeof companyId === 'string';

    if (!isValidUnitId && !isValidCompanyId) {
      console.error('🔍 [AUDIT] ERRO: Nenhum identificador válido para buscar PGRs:', {
        unitId,
        companyId,
        unitIdValid: isValidUnitId,
        companyIdValid: isValidCompanyId
      });
      setPgrs([]); // Limpar lista
      return;
    }

    try {
      setLoading(true);

      let response;
      // 🎯 PRIORIDADE: Sempre tentar filtrar por unidade primeiro se disponível
      if (isValidUnitId) {
        console.log('🔍 [AUDIT] PRIORIDADE - Chamando API getPGRsByUnit com Unit ID:', unitId);
        response = await pgrService.getPGRsByUnit(unitId);
      } else if (isValidCompanyId) {
        console.log('🔍 [AUDIT] FALLBACK - Chamando API getPGRsByCompany com Company ID:', companyId);
        response = await pgrService.getPGRsByCompany(companyId);
      }

      console.log('🔍 [AUDIT] Resposta da API recebida:', {
        success: response?.success,
        dataLength: response?.data?.length || 0,
        filtradoPor: isValidUnitId ? 'unitId' : 'companyId',
        unitIdUsed: isValidUnitId ? unitId : null,
        companyIdUsed: !isValidUnitId ? companyId : null,
        data: response?.data
      });

      // 🔥 CORREÇÃO CRONOLÓGICA: Garantir ordenação por createdAt DESC no frontend
      const sortedPgrs = (response?.data || []).sort((a, b) => {
        const dateA = new Date(a.createdAt);
        const dateB = new Date(b.createdAt);
        return dateB - dateA; // DESC: mais recente primeiro
      });

      setPgrs(sortedPgrs);
      console.log('🔍 [AUDIT] Estado PGRs atualizado com', sortedPgrs.length, 'registros');
      console.log('🔍 [AUDIT] Ordenação cronológica aplicada:', {
        totalPgrs: sortedPgrs.length,
        primeiroCreatedAt: sortedPgrs[0]?.createdAt,
        ultimoCreatedAt: sortedPgrs[sortedPgrs.length - 1]?.createdAt,
        ordenacao: 'createdAt DESC (mais recente primeiro)'
      });
    } catch (error) {
      console.error('🔍 [AUDIT] Erro ao carregar PGRs:', error);
      setPgrs([]); // Limpar lista em caso de erro
      toast({
        title: "Erro",
        description: "Não foi possível carregar os PGRs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      console.log('🔍 [AUDIT] Carregamento de PGRs finalizado');
    }
  }, [selectedUnit?.id, selectedUnit?.CompanyId, getCompanyId, toast]);

  // Carregar PGRs quando a empresa mudar
  useEffect(() => {
    console.log('🔍 [AUDIT] useEffect disparado - recarregando PGRs devido a mudança de dependências');
    loadPGRs();
  }, [loadPGRs]);

  // Handlers
  const handleCreatePGR = () => {
    setShowCreateModal(true);
  };

  // Handler para sucesso na criação/edição de PGR
  const handlePGRSuccess = () => {
    // 🔍 AUDITORIA LOG 4: Sucesso na operação de PGR
    console.log('🔍 [AUDIT] PGR salvo com sucesso - recarregando lista e limpando estado de edição');

    // Recarregar lista de PGRs em tempo real
    loadPGRs();
    // Limpar estado de edição
    setEditingPGR(null);

    console.log('🔍 [AUDIT] Lista recarregada e estado de edição limpo');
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
    // 🔍 AUDITORIA LOG 3: Edição de PGR
    console.log('🔍 [AUDIT] Iniciando edição de PGR:', {
      pgrId: pgr.id,
      pgrIdentificador: pgr.identificador,
      companyId: pgr.companyId,
      timestamp: new Date().toISOString()
    });

    try {
      setLoading(true);

      // Buscar PGR completo com todas as associações
      console.log('🔍 [AUDIT] Chamando API getPGRById para ID:', pgr.id);
      const response = await pgrService.getPGRById(pgr.id);

      console.log('🔍 [AUDIT] Resposta da API getPGRById:', {
        success: response.success,
        hasData: !!response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
        pgrFunctionsCount: response.data?.pgrFunctions?.length || 0,
        pgrRisksCount: response.data?.pgrRisks?.length || 0,
        pgrEquipmentsCount: response.data?.pgrEquipments?.length || 0
      });

      if (response.success) {
        console.log('🔍 [AUDIT] Setando PGR para edição e abrindo modal');
        setEditingPGR(response.data);
        setShowCreateModal(true);

        toast({
          title: "Carregando PGR",
          description: "Dados carregados para edição",
        });
      } else {
        console.log('🔍 [AUDIT] API retornou success: false');
      }
    } catch (error) {
      console.error('🔍 [AUDIT] Erro ao carregar PGR para edição:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados do PGR",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      console.log('🔍 [AUDIT] Processo de edição finalizado');
    }
  };

  // === FUNÇÕES PCMSO ===

  const handleCreatePCMSO = (pgr) => {
    console.log('🔍 [PCMSO] Iniciando criação de PCMSO para PGR:', pgr.identificador);
    setSelectedPGRForPCMSO(pgr);
    setShowCreatePCMSOModal(true);
  };

  const handleViewPCMSO = async (pgr) => {
    try {
      console.log('🔍 [PCMSO] Visualizando PCMSO do PGR:', pgr.identificador);

      // Verificar se o PGR já tem PCMSO carregado
      if (pgr.pcmso && pgr.pcmso.id) {
        setSelectedPCMSOId(pgr.pcmso.id);
        setShowViewPCMSOModal(true);
      } else {
        // Buscar PCMSO por PGR ID
        const response = await pcmsoService.getPCMSOByPGR(pgr.id);
        if (response.success && response.data) {
          setSelectedPCMSOId(response.data.id);
          setShowViewPCMSOModal(true);
        } else {
          toast({
            title: "Aviso",
            description: "PCMSO não encontrado para este PGR",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Erro ao buscar PCMSO:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar PCMSO",
        variant: "destructive",
      });
    }
  };

  const handlePCMSOSuccess = (pcmsoData) => {
    console.log('🔍 [PCMSO] PCMSO criado/atualizado com sucesso:', pcmsoData.identificador);

    // Recarregar lista de PGRs para atualizar status do PCMSO
    loadPGRs();

    toast({
      title: "Sucesso",
      description: `PCMSO ${pcmsoData.identificador} processado com sucesso`,
    });
  };

  const closePCMSOModals = () => {
    setShowCreatePCMSOModal(false);
    setShowViewPCMSOModal(false);
    setSelectedPGRForPCMSO(null);
    setSelectedPCMSOId(null);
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
            Gestão integrada de PGR e PCMSO para Segurança e Saúde do Trabalho
          </p>
        </div>
      </div>

      {/* Conteúdo Principal - PGR com PCMSO integrado */}
      <div className="space-y-6">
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
          {!getCompanyId ? (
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
                        <TableHead className="font-semibold text-foreground">
                          Id
                          <span className="text-xs text-muted-foreground ml-1">(↓ Mais recente)</span>
                        </TableHead>
                        <TableHead className="font-semibold text-foreground">Elaboração</TableHead>
                        <TableHead className="font-semibold text-foreground">Validade</TableHead>
                        <TableHead className="font-semibold text-foreground">Responsável</TableHead>
                        <TableHead className="font-semibold text-foreground">Status</TableHead>
                        <TableHead className="font-semibold text-foreground">Expostos</TableHead>
                        <TableHead className="font-semibold text-foreground text-center">PCMSO</TableHead>
                        <TableHead className="w-[120px] font-semibold text-foreground text-center">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pgrs.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="py-12 text-center">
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
                              {/* Coluna PCMSO - Ação condicional */}
                              {pgr.pcmso ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleViewPCMSO(pgr)}
                                  title="Visualizar PCMSO"
                                  className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleCreatePCMSO(pgr)}
                                  title="Cadastrar PCMSO"
                                  className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              )}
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
        </div>

      {/* Modal de Criação de PGR */}
      <CreatePGRModal
        open={showCreateModal}
        onClose={handleCloseModal}
        onSuccess={handlePGRSuccess}
        companyId={getCompanyId}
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

      {/* Modal de Criação de PCMSO */}
      <CreatePCMSOModal
        open={showCreatePCMSOModal}
        onClose={closePCMSOModals}
        onSuccess={handlePCMSOSuccess}
        pgr={selectedPGRForPCMSO}
      />

      {/* Modal de Visualização de PCMSO */}
      <ViewPCMSOModal
        open={showViewPCMSOModal}
        onClose={closePCMSOModals}
        onSuccess={handlePCMSOSuccess}
        pcmsoId={selectedPCMSOId}
      />
    </div>
  );
};

export default ProgramasSst;
