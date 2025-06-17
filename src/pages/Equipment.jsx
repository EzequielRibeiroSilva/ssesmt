import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { toast } from "sonner";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

// Custom components
import SearchBar from "../components/SearchBar";
import AddEquipmentForm from "../components/AddEquipmentForm";
import EditEquipmentForm from "../components/EditEquipmentForm";

// Services
import { getEquipments, deleteEquipment } from "../services/equipmentService";

// Icons
import { HardHat, Plus, Edit, Trash2, Shield, ChevronLeft, ChevronRight } from "lucide-react";

const Equipment = () => {
  const { user } = useContext(AuthContext);
  const [equipments, setEquipments] = useState([]);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [isEditFormOpen, setIsEditFormOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [selectedEquipments, setSelectedEquipments] = useState([]);

  // Estados de paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10); // 10 itens por página

  // Buscar EPIs da empresa
  const fetchEquipments = async () => {
    try {
      setLoading(true);
      const data = await getEquipments();
      console.log("EPIs carregados:", data);
      setEquipments(data);
      setFilteredEquipments(data);
    } catch (error) {
      console.error("Erro ao carregar EPIs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEquipments();
  }, []);

  // Calcular dados de paginação
  const totalPages = Math.ceil(filteredEquipments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentEquipments = filteredEquipments.slice(startIndex, endIndex);

  // Busca
  const handleSearch = (searchTerm) => {
    if (!searchTerm.trim()) {
      setFilteredEquipments(equipments);
    } else {
      const filtered = equipments.filter((equipment) =>
        equipment.ca.toLowerCase().includes(searchTerm.toLowerCase()) ||
        equipment.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        equipment.protectionType.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredEquipments(filtered);
    }
    // Reset para primeira página quando buscar
    setCurrentPage(1);
  };

  // Funções de paginação
  const goToPage = (page) => {
    setCurrentPage(page);
  };

  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  // Formulário de adição
  const handleOpenAddForm = () => {
    setIsAddFormOpen(true);
  };

  const handleCloseAddForm = () => {
    setIsAddFormOpen(false);
  };

  const handleSaveAddForm = async (formData) => {
    console.log("Novo EPI cadastrado:", formData);
    await fetchEquipments(); // Recarrega a lista
    setIsAddFormOpen(false);
  };

  // Formulário de edição
  const handleOpenEditForm = (equipment) => {
    setEditFormData({
      id: equipment.id,
      ca: equipment.ca,
      description: equipment.description,
      protectionType: equipment.protectionType,
    });
    setIsEditFormOpen(true);
  };

  const handleCloseEditForm = () => {
    setIsEditFormOpen(false);
    setEditFormData({});
  };

  const handleSaveEditForm = async (formData) => {
    console.log("EPI editado:", formData);
    await fetchEquipments(); // Recarrega a lista
    setIsEditFormOpen(false);
    setEditFormData({});
  };

  // Seleção de EPIs
  const toggleSelectEquipment = (equipmentId) => {
    setSelectedEquipments(prev =>
      prev.includes(equipmentId)
        ? prev.filter(id => id !== equipmentId)
        : [...prev, equipmentId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedEquipments.length === currentEquipments.length && currentEquipments.length > 0) {
      // Desmarcar todos da página atual
      setSelectedEquipments(prev => prev.filter(id => !currentEquipments.map(eq => eq.id).includes(id)));
    } else {
      // Marcar todos da página atual
      const currentIds = currentEquipments.map(eq => eq.id);
      setSelectedEquipments(prev => [...new Set([...prev, ...currentIds])]);
    }
  };

  // Excluir EPI
  const handleDeleteEquipment = async (equipmentId) => {
    try {
      await deleteEquipment(equipmentId);
      await fetchEquipments(); // Recarrega a lista
      toast.success("EPI excluído com sucesso");
    } catch (error) {
      console.error("Erro ao excluir EPI:", error);
      toast.error("Erro ao excluir EPI. Tente novamente.");
    }
  };

  // Excluir múltiplos EPIs
  const handleDeleteSelected = async () => {
    if (selectedEquipments.length === 0) return;

    try {
      await Promise.all(selectedEquipments.map(id => deleteEquipment(id)));
      await fetchEquipments(); // Recarrega a lista
      setSelectedEquipments([]);
      toast.success("EPIs excluídos com sucesso");
    } catch (error) {
      console.error("Erro ao excluir EPIs:", error);
      toast.error("Erro ao excluir EPIs. Tente novamente.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-40" />
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header - Design Minimalista */}
      <div className="space-y-6">
        {/* Title and Actions */}
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <HardHat className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Equipamentos
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {filteredEquipments.length} {filteredEquipments.length === 1 ? 'EPI cadastrado' : 'EPIs cadastrados'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Gerencie os equipamentos de proteção individual da empresa
            </p>
          </div>

          {/* Action Buttons - Mobile Stack */}
          <div className="flex flex-col space-y-2 lg:flex-row lg:items-center lg:space-y-0 lg:space-x-4">
            {/* Delete Button */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  disabled={selectedEquipments.length === 0}
                  variant={selectedEquipments.length > 0 ? "destructive" : "secondary"}
                  className="w-full lg:w-auto flex items-center justify-center space-x-2"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Excluir ({selectedEquipments.length})</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tem certeza que deseja excluir {selectedEquipments.length} EPI(s) selecionado(s)?
                    Esta ação não pode ser desfeita.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteSelected}>
                    Excluir
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Add Button */}
            <Button
              onClick={handleOpenAddForm}
              className="w-full lg:w-auto flex items-center justify-center space-x-2 font-medium"
            >
              <Plus className="h-4 w-4" />
              <span>Cadastrar EPI</span>
            </Button>
          </div>
        </div>

        {/* Search Bar - Mobile Full Width */}
        <div className="w-full max-w-md">
          <SearchBar
            onSearch={handleSearch}
            placeholder="Pesquisar EPI..."
          />
        </div>
      </div>

      {/* Desktop Table - Hidden on Mobile */}
      <Card className="hidden lg:block border-0 shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/50">
                <TableHead className="w-[50px] font-semibold text-foreground">
                  <Checkbox
                    checked={currentEquipments.length > 0 && currentEquipments.every(eq => selectedEquipments.includes(eq.id))}
                    onCheckedChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead className="font-semibold text-foreground">C.A.</TableHead>
                <TableHead className="font-semibold text-foreground">Descrição do EPI</TableHead>
                <TableHead className="font-semibold text-foreground">Tipo de Proteção</TableHead>
                <TableHead className="w-[150px] font-semibold text-foreground">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentEquipments.length > 0 ? (
                currentEquipments.map((equipment) => (
                  <TableRow key={equipment.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedEquipments.includes(equipment.id)}
                        onCheckedChange={() => toggleSelectEquipment(equipment.id)}
                      />
                    </TableCell>
                    <TableCell className="font-mono text-sm font-medium">
                      {equipment.ca}
                    </TableCell>
                    <TableCell className="font-medium">
                      {equipment.description}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {equipment.protectionType || 'Não especificado'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEditForm(equipment)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                              <AlertDialogDescription>
                                Tem certeza que deseja excluir o EPI "{equipment.description}"?
                                Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteEquipment(equipment.id)}>
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12">
                    <div className="flex flex-col items-center space-y-3">
                      <div className="p-4 rounded-full bg-primary/10 w-fit">
                        <Shield className="h-12 w-12 text-primary/60" />
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-foreground">
                          Nenhum EPI cadastrado
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Clique em "Cadastrar EPI" para adicionar o primeiro EPI
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Mobile Cards - Visible only on Mobile */}
      <div className="lg:hidden space-y-3">
        {currentEquipments.length > 0 ? (
          currentEquipments.map((equipment) => (
            <Card
              key={equipment.id}
              className={`border-0 shadow-sm ${selectedEquipments.includes(equipment.id) ? 'ring-2 ring-primary/20 bg-muted/30' : ''}`}
            >
              <CardContent className="p-4">
                <div className="space-y-3">
                  {/* Header with Checkbox and CA */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <Checkbox
                        checked={selectedEquipments.includes(equipment.id)}
                        onCheckedChange={() => toggleSelectEquipment(equipment.id)}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base truncate">
                          {equipment.description}
                        </h3>
                        <p className="text-sm text-muted-foreground font-mono">
                          C.A.: {equipment.ca}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="ml-2 text-xs">
                      {equipment.protectionType || 'Não especificado'}
                    </Badge>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEditForm(equipment)}
                      className="flex-1"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Excluir
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                          <AlertDialogDescription>
                            Tem certeza que deseja excluir o EPI "{equipment.description}"?
                            Esta ação não pode ser desfeita.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteEquipment(equipment.id)}>
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-8">
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="p-4 rounded-full bg-primary/10 w-fit">
                  <Shield className="h-12 w-12 text-primary/60" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Nenhum EPI cadastrado</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Clique em "Cadastrar EPI" para adicionar o primeiro EPI
                  </p>
                </div>
                <Button onClick={handleOpenAddForm} className="mt-4 font-medium">
                  <Plus className="h-4 w-4 mr-2" />
                  Cadastrar EPI
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Paginação */}
      {filteredEquipments.length > itemsPerPage && (
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Informações da paginação */}
              <div className="text-sm text-muted-foreground">
                Mostrando {startIndex + 1} a {Math.min(endIndex, filteredEquipments.length)} de {filteredEquipments.length} EPIs
              </div>

              {/* Controles de paginação */}
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToPreviousPage}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Anterior
                </Button>

                {/* Números das páginas */}
                <div className="flex items-center space-x-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                    // Mostrar apenas algumas páginas para não sobrecarregar
                    if (
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      return (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => goToPage(page)}
                          className="w-8 h-8 p-0"
                        >
                          {page}
                        </Button>
                      );
                    } else if (
                      page === currentPage - 2 ||
                      page === currentPage + 2
                    ) {
                      return <span key={page} className="text-muted-foreground">...</span>;
                    }
                    return null;
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                >
                  Próxima
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modal de Cadastro */}
      <AddEquipmentForm
        isOpen={isAddFormOpen}
        onClose={handleCloseAddForm}
        onSave={handleSaveAddForm}
      />

      {/* Modal de Edição */}
      {isEditFormOpen && (
        <EditEquipmentForm
          isOpen={isEditFormOpen}
          onClose={handleCloseEditForm}
          onSave={handleSaveEditForm}
          formData={editFormData}
          setFormData={setEditFormData}
        />
      )}
    </div>
  );
};

export default Equipment;
