import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, FileText, Eye, Download, Edit, Calendar, Users, CheckCircle } from "lucide-react";
import CreatePGRModal from "@/components/pgr/CreatePGRModal";
import CreatePCMSOModal from "@/components/pcmso/CreatePCMSOModal";
import PGRInfoModal from "@/components/pgr/PGRInfoModal";
import PCMSOInfoModal from "@/components/pcmso/PCMSOInfoModal";
import pgrService from "@/services/pgr.service";
import { useUnit } from "@/context/UnitContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";


const ProgramasSst = () => {
  const [pgrs, setPgrs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showPCMSOModal, setShowPCMSOModal] = useState(false);
  const [showPCMSOInfoModal, setShowPCMSOInfoModal] = useState(false);
  const [selectedPGRId, setSelectedPGRId] = useState(null);
  const [selectedPCMSOId, setSelectedPCMSOId] = useState(null);
  const [editingPGR, setEditingPGR] = useState(null);
  const [editingPCMSO, setEditingPCMSO] = useState(null);
  const [selectedPGRForPCMSO, setSelectedPGRForPCMSO] = useState(null);

  const { selectedUnit } = useUnit();
  const { user } = useAuth();
  const { toast } = useToast();

  // Obter ID da empresa (memoizado para evitar re-renderizações)
  const getCompanyId = useMemo(() => {
    const hasValidSelectedUnit = selectedUnit?.id && selectedUnit?.CompanyId;

    // Para usuários common, usar o CompanyId da unidade selecionada se disponível e válida
    if (user?.type === 'common' && hasValidSelectedUnit) {
      return selectedUnit.CompanyId;
    }

    // Para usuários master, usar o CompanyId da unidade selecionada se disponível e válida
    if (user?.type === 'master' && hasValidSelectedUnit) {
      return selectedUnit.CompanyId;
    }

    // Fallback: usar o ID da empresa do usuário apenas se não há unidade selecionada
    if (user?.company?.id) {
      return user.company.id;
    }

    return null;
  }, [user?.email, user?.type, user?.company?.id, selectedUnit?.CompanyId, selectedUnit?.id]);

  // Carregar PGRs da unidade selecionada (memoizado para evitar re-criações)
  const loadPGRs = useCallback(async () => {
    const unitId = selectedUnit?.id;
    const companyId = getCompanyId;

    const isValidUnitId = unitId && unitId !== 'undefined' && unitId !== 'null' && typeof unitId === 'string';
    const isValidCompanyId = companyId && companyId !== 'undefined' && companyId !== 'null' && typeof companyId === 'string';

    if (!isValidUnitId && !isValidCompanyId) {
      setPgrs([]);
      return;
    }

    try {
      setLoading(true);

      let response;
      // Sempre tentar filtrar por unidade primeiro se disponível
      if (isValidUnitId) {
        response = await pgrService.getPGRsByUnit(unitId);
      } else if (isValidCompanyId) {
        response = await pgrService.getPGRsByCompany(companyId);
      }

      if (response?.success && Array.isArray(response.data)) {
        // Ordenar por data de criação (mais recente primeiro)
        const sortedPgrs = response.data.sort((a, b) => {
          const dateA = new Date(a.createdAt);
          const dateB = new Date(b.createdAt);
          return dateB - dateA; // DESC: mais recente primeiro
        });

        setPgrs(sortedPgrs);
      } else {
        setPgrs([]);
      }
    } catch (error) {
      setPgrs([]);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os PGRs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [selectedUnit?.id, selectedUnit?.CompanyId, getCompanyId, toast]);

  // Carregar PGRs quando a empresa mudar
  useEffect(() => {
    loadPGRs();
  }, [loadPGRs]);

  // Handlers
  const handleCreatePGR = () => {
    // ✅ CORREÇÃO EMERGENCIAL: Log detalhado para rastrear logout
    console.log('🔍 [PGR BUTTON] Botão [+ Novo PGR] clicado');
    console.log('🔍 [PGR BUTTON] Estado atual:', {
      user: user?.email,
      selectedUnit: selectedUnit?.name,
      showCreateModal: showCreateModal,
      timestamp: new Date().toISOString()
    });

    try {
      console.log('🔍 [PGR BUTTON] Limpando estado de edição...');
      setEditingPGR(null);

      console.log('🔍 [PGR BUTTON] Abrindo modal...');
      setShowCreateModal(true);

      console.log('✅ [PGR BUTTON] Modal aberto com sucesso');
    } catch (error) {
      console.error('❌ [PGR BUTTON] Erro ao abrir modal:', error);
      console.error('❌ [PGR BUTTON] Stack trace:', error.stack);
    }
  };

  // Handler para sucesso na criação/edição de PGR
  const handlePGRSuccess = (pgrData) => {
    // ✅ CORREÇÃO: Remover toast duplicado - o modal já exibe o toast
    // Apenas recarregar lista e limpar estado
    console.log('✅ [PGR SUCCESS] PGR criado/atualizado:', pgrData?.identificador);

    // Recarregar lista de PGRs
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
    setSelectedPGRId(pgr.id);
    setShowInfoModal(true);
  };

  const handleDownload = async (pgr) => {
    try {
      const blob = await pgrService.downloadPGR(pgr.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `PGR_${pgr.identificador}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível baixar o PGR",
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
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados do PGR",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // === FUNÇÕES PCMSO ===

  const handleCreatePCMSO = async (pgr) => {
    try {
      setLoading(true);

      // Buscar PGR completo com pgrFunctions antes de abrir modal
      const response = await pgrService.getPGRById(pgr.id);

      if (response.success) {
        setSelectedPGRForPCMSO(response.data);
        setShowPCMSOModal(true);
      } else {
        toast({
          title: "Erro",
          description: "Não foi possível carregar os dados completos do PGR",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao carregar dados do PGR",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewPCMSO = async (pgr) => {
    try {
      // Verificar se o PGR já tem PCMSO carregado
      if (pgr.pcmso && pgr.pcmso.id) {
        setSelectedPCMSOId(pgr.pcmso.id);
        setShowPCMSOInfoModal(true);
      } else {
        toast({
          title: "Aviso",
          description: "Este PGR ainda não possui PCMSO associado",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao carregar PCMSO",
        variant: "destructive",
      });
    }
  };

  const handlePCMSOSuccess = (pcmsoData) => {
    // ✅ CORREÇÃO: Remover toast duplicado - o modal já exibe o toast
    console.log('✅ [PCMSO SUCCESS] PCMSO criado/atualizado:', pcmsoData?.identificador);

    // Recarregar lista de PGRs para atualizar status do PCMSO
    loadPGRs();
  };

  const handleClosePCMSOModal = () => {
    setShowPCMSOModal(false);
    setSelectedPGRForPCMSO(null);
    setEditingPCMSO(null);
  };

  const handleEditPCMSO = async (pcmso) => {
    try {
      setLoading(true);

      // Buscar PGR completo com pgrFunctions para edição
      const response = await pgrService.getPGRById(pcmso.pgrId);

      if (response.success) {
        setSelectedPGRForPCMSO(response.data);
        setEditingPCMSO(pcmso);
        setShowPCMSOModal(true);
      } else {
        toast({
          title: "Erro",
          description: "Não foi possível carregar os dados do PGR para edição",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao carregar dados do PGR",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Função para formatar data
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('pt-BR');
    } catch {
      return 'Data inválida';
    }
  };

  // Função para determinar status do PGR
  const getPGRStatus = (pgr) => {
    if (!pgr.dataValidade) return { text: 'Sem validade', variant: 'secondary' };

    const today = new Date();
    const validadeDate = new Date(pgr.dataValidade);
    const diffTime = validadeDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { text: 'Vencido', variant: 'destructive' };
    } else if (diffDays <= 30) {
      return { text: 'Vence em breve', variant: 'warning' };
    } else {
      return { text: 'Válido', variant: 'success' };
    }
  };

  // Função para determinar status do PCMSO
  const getPCMSOStatus = (pgr) => {
    if (pgr.pcmso && pgr.pcmso.id) {
      return { text: 'Criado', variant: 'success', icon: FileText };
    } else {
      return { text: 'Pendente', variant: 'warning', icon: null };
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando programas SST...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Programa de Gerenciamento de Riscos</h1>
          <p className="text-muted-foreground">
            Gerencie os documentos PGR e associe riscos às funções da empresa
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleCreatePGR} className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Novo PGR
          </Button>
        </div>
      </div>

      {/* Lista de PGRs */}
      <div className="grid gap-4">
        {pgrs.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum PGR encontrado</h3>
              <p className="text-muted-foreground text-center mb-4">
                Comece criando seu primeiro Programa de Gerenciamento de Riscos
              </p>
              <Button onClick={handleCreatePGR}>
                <Plus className="mr-2 h-4 w-4" />
                Criar primeiro PGR
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-4 font-medium">Id (+ Mais recente)</th>
                  <th className="text-left p-4 font-medium">Elaboração</th>
                  <th className="text-left p-4 font-medium">Validade</th>
                  <th className="text-left p-4 font-medium">Status</th>
                  <th className="text-left p-4 font-medium">Expostos</th>
                  <th className="text-left p-4 font-medium">PCMSO</th>
                  <th className="text-left p-4 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {pgrs.map((pgr) => {
                  const pgrStatus = getPGRStatus(pgr);
                  const pcmsoStatus = getPCMSOStatus(pgr);
                  const StatusIcon = pcmsoStatus.icon;

                  return (
                    <tr key={pgr.id} className="border-b hover:bg-muted/50">
                      <td className="p-4">
                        <div className="font-medium">{pgr.identificador}</div>
                        <div className="text-sm text-muted-foreground">
                          {pgr.responsavelTecnico}
                        </div>
                      </td>
                      <td className="p-4 text-sm">
                        {formatDate(pgr.dataElaboracao)}
                      </td>
                      <td className="p-4 text-sm">
                        {formatDate(pgr.dataValidade)}
                      </td>
                      <td className="p-4">
                        <Badge variant={pgrStatus.variant}>
                          {pgrStatus.text}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          <span className="text-sm">{pgr.totalExpostos || 0}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {pcmsoStatus.text === 'Pendente' ? (
                            <Badge
                              variant="secondary"
                              className="cursor-pointer hover:bg-gray-200 transition-colors"
                              onClick={() => handleCreatePCMSO(pgr)}
                            >
                              {pcmsoStatus.text}
                            </Badge>
                          ) : (
                            <div
                              className="flex items-center justify-center cursor-pointer hover:bg-gray-100 p-2 rounded transition-colors"
                              onClick={() => handleViewPCMSO(pgr)}
                              title="Visualizar informações do PCMSO"
                            >
                              <FileText className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewDetails(pgr)}
                            title="Visualizar detalhes"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownload(pgr)}
                            title="Baixar PDF"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(pgr)}
                            title="Editar"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>

                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modais */}
      <CreatePGRModal
        open={showCreateModal}
        onClose={handleCloseModal}
        onSuccess={handlePGRSuccess}
        companyId={getCompanyId}
        editingPGR={editingPGR}
      />

      <PGRInfoModal
        isOpen={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        pgrId={selectedPGRId}
      />

      <CreatePCMSOModal
        open={showPCMSOModal}
        onClose={handleClosePCMSOModal}
        onSuccess={handlePCMSOSuccess}
        pgr={selectedPGRForPCMSO}
        editingPCMSO={editingPCMSO}
      />

      <PCMSOInfoModal
        isOpen={showPCMSOInfoModal}
        onClose={() => setShowPCMSOInfoModal(false)}
        pcmsoId={selectedPCMSOId}
        onEdit={handleEditPCMSO}
      />
    </div>
  );
};

export default ProgramasSst;
