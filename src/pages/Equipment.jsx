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
import { HardHat, Plus, Edit, Trash2, Shield } from "lucide-react";

const Equipment = () => {
  const { user } = useContext(AuthContext);
  const [equipments, setEquipments] = useState([]);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [isEditFormOpen, setIsEditFormOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [selectedEquipments, setSelectedEquipments] = useState([]);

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

  // Busca
  const handleSearch = (searchTerm) => {
    if (!searchTerm.trim()) {
      setFilteredEquipments(equipments);
      return;
    }

    const filtered = equipments.filter((equipment) =>
      equipment.ca.toLowerCase().includes(searchTerm.toLowerCase()) ||
      equipment.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      equipment.protectionType.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredEquipments(filtered);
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
    if (selectedEquipments.length === filteredEquipments.length) {
      setSelectedEquipments([]);
    } else {
      setSelectedEquipments(filteredEquipments.map(eq => eq.id));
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <HardHat className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-2xl font-semibold tracking-tight">
              {filteredEquipments.length} EPIs Cadastrados
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Gerencie os equipamentos de proteção individual da empresa
          </p>
        </div>

        <div className="flex items-center space-x-4">
          <SearchBar
            onSearch={handleSearch}
            placeholder="Pesquise um EPI"
          />
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                disabled={selectedEquipments.length === 0}
                variant={selectedEquipments.length > 0 ? "destructive" : "secondary"}
                className="flex items-center space-x-2"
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
          <Button onClick={handleOpenAddForm} className="flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>Cadastrar EPI</span>
          </Button>
        </div>
      </div>

      {/* Tabela de EPIs */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">
                  <Checkbox
                    checked={selectedEquipments.length === filteredEquipments.length && filteredEquipments.length > 0}
                    onCheckedChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead>C.A.</TableHead>
                <TableHead>Descrição do EPI</TableHead>
                <TableHead>Tipo de Proteção</TableHead>
                <TableHead className="w-[150px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEquipments.length > 0 ? (
                filteredEquipments.map((equipment) => (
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
                  <TableCell colSpan={5} className="text-center py-8">
                    <div className="flex flex-col items-center space-y-2">
                      <Shield className="h-8 w-8 text-muted-foreground/50" />
                      <span className="text-lg font-medium text-muted-foreground">
                        Nenhum EPI cadastrado
                      </span>
                      <span className="text-sm text-muted-foreground">
                        Clique em "Cadastrar EPI" para adicionar o primeiro EPI
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
