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

const ProgramasSst = () => {
  const [activeTab, setActiveTab] = useState('pgr');
  const [pgrs, setPgrs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { selectedUnit } = useUnit();
  const { user } = useAuth();
  const { toast } = useToast();

  // Obter ID da empresa
  const getCompanyId = () => {
    // Para usuários common, usar o ID da empresa do usuário
    if (user?.type === 'common' && user?.company?.id) {
      return user.company.id;
    }

    // Para usuários master, usar o companyId da unidade selecionada
    if (selectedUnit?.companyId) {
      return selectedUnit.companyId;
    }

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

  // Handler para sucesso na criação de PGR
  const handlePGRSuccess = () => {
    // Recarregar lista de PGRs em tempo real
    loadPGRs();
  };

  const handleViewDetails = (pgr) => {
    // TODO: Abrir modal de detalhes
    console.log('Ver detalhes do PGR:', pgr);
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

  const handleEdit = (pgr) => {
    // TODO: Abrir modal de edição
    console.log('Editar PGR:', pgr);
  };

  const handleDelete = async (pgr) => {
    if (!confirm('Tem certeza que deseja excluir este PGR?')) return;

    try {
      await pgrService.deletePGR(pgr.id);
      toast({
        title: "Sucesso",
        description: "PGR excluído com sucesso",
      });
      loadPGRs(); // Recarregar lista
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível excluir o PGR",
        variant: "destructive",
      });
    }
  };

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
            /* Tabela de PGRs - Sempre mostrar */
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="h-5 w-5" />
                  <span>PGRs Cadastrados - {user?.company?.name || selectedUnit?.Company?.name || 'Empresa'}</span>
                </CardTitle>
                <CardDescription>
                  Histórico de PGRs da empresa em ordem decrescente
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-4 font-medium text-sm text-muted-foreground">
                          Data de Elaboração
                        </th>
                        <th className="text-left py-3 px-4 font-medium text-sm text-muted-foreground">
                          Data de Validade
                        </th>
                        <th className="text-left py-3 px-4 font-medium text-sm text-muted-foreground">
                          Responsável Técnico
                        </th>
                        <th className="text-left py-3 px-4 font-medium text-sm text-muted-foreground">
                          Status
                        </th>
                        <th className="text-left py-3 px-4 font-medium text-sm text-muted-foreground">
                          Funções Vinculadas
                        </th>
                        <th className="text-right py-3 px-4 font-medium text-sm text-muted-foreground">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pgrs.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="py-12 text-center">
                            <div className="text-gray-400 mb-4">
                              <FileText className="mx-auto h-12 w-12" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum PGR Cadastrado</h3>
                            <p className="text-gray-500 mb-4">
                              Comece criando o primeiro PGR para {user?.company?.name || selectedUnit?.Company?.name || 'sua empresa'}.
                            </p>
                            <Button onClick={handleCreatePGR}>
                              <Plus className="mr-2 h-4 w-4" />
                              Criar Primeiro PGR
                            </Button>
                          </td>
                        </tr>
                      ) : (
                        pgrs.map((pgr) => {
                          const statusInfo = pgrService.getStatusInfo(pgr.status);
                          return (
                            <tr key={pgr.id} className="border-b hover:bg-gray-50">
                              <td className="py-3 px-4 text-sm">
                                {pgrService.formatDate(pgr.dataElaboracao)}
                              </td>
                              <td className="py-3 px-4 text-sm">
                                {pgrService.formatDate(pgr.dataValidade)}
                              </td>
                              <td className="py-3 px-4 text-sm">
                                <div>
                                  <div className="font-medium">{pgr.responsavelTecnico}</div>
                                  <div className="text-xs text-muted-foreground">{pgr.cargoResponsavel}</div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-sm">
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color}`}>
                                  {statusInfo.icon} {statusInfo.label}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-sm">
                                <span className="font-medium">{pgr.totalFuncoes || 0}</span> função(ões)
                              </td>
                              <td className="py-3 px-4 text-sm">
                                <div className="flex items-center justify-end space-x-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleViewDetails(pgr)}
                                    title="Ver Detalhes"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                  {pgr.documentoPath && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDownload(pgr)}
                                      title="Download Documento"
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
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(pgr)}
                                    title="Excluir"
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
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
        onClose={() => setShowCreateModal(false)}
        onSuccess={handlePGRSuccess}
        companyId={getCompanyId()}
      />
    </div>
  );
};

export default ProgramasSst;
