import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUnit } from '../context/UnitContext';
import { createUnit, updateUnit, deleteUnit } from '../services/unit.service';

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Icons
import { Building2, Plus, Edit, Trash2, MapPin, Phone, Mail, Users, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";

// Utils
import { formatCNPJ, unformatCNPJ } from '@/utils/formatters';


const UnitsManagement = () => {
  const { user } = useAuth();
  const { units, refreshUnits, getUnitLimitInfo } = useUnit();
  const [showModal, setShowModal] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    cnpj: '',
    address: '',
    phone: '',
    email: '',
    isMainUnit: false
  });
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Estados para paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const limitInfo = getUnitLimitInfo();

  useEffect(() => {
    refreshUnits();
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    try {
      // Preparar dados com CNPJ sem formatação
      const unitData = {
        ...formData,
        cnpj: unformatCNPJ(formData.cnpj)
      };

      if (editingUnit) {
        await updateUnit(editingUnit.id, unitData);
        setSuccessMessage('Unidade atualizada com sucesso!');
      } else {
        await createUnit(unitData);
        setSuccessMessage('Unidade criada com sucesso!');
      }

      await refreshUnits();
      handleCloseModal();
    } catch (error) {
      console.error('Erro ao salvar unidade:', error);
      setErrorMessage(
        error.response?.data?.message || 
        'Erro ao salvar unidade. Verifique os dados e tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (unit) => {
    setEditingUnit(unit);
    setFormData({
      name: unit.name,
      cnpj: unit.cnpj,
      address: unit.address || '',
      phone: unit.phone || '',
      email: unit.email || '',
      isMainUnit: unit.isMainUnit
    });
    setShowModal(true);
  };

  const handleDelete = async (unit) => {
    try {
      await deleteUnit(unit.id);
      setSuccessMessage('Unidade excluída com sucesso!');
      await refreshUnits();
    } catch (error) {
      console.error('Erro ao excluir unidade:', error);
      setErrorMessage(
        error.response?.data?.message ||
        'Erro ao excluir unidade.'
      );
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingUnit(null);
    setFormData({
      name: '',
      cnpj: '',
      address: '',
      phone: '',
      email: '',
      isMainUnit: false
    });
    setErrorMessage('');
  };

  const showSuccessMessage = (message) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // Funções de paginação
  const totalPages = Math.ceil(units.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentUnits = units.slice(startIndex, endIndex);

  const goToPage = (page) => {
    setCurrentPage(page);
  };

  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  return (
    <div className="max-w-[1366px] h-screen mx-auto">
      <div className="pt-8 px-4">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Gestão de Unidades</h1>
            <p className="text-gray-600 mt-1">
              Gerencie as unidades da sua empresa
            </p>
          </div>
          
          {limitInfo.canCreate && (
            <button
              onClick={() => setShowModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              ➕ Nova Unidade
            </button>
          )}
        </div>

        {/* Resumo */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Resumo</h3>
              <p className="text-gray-600">
                {limitInfo.current}/{limitInfo.max} unidades utilizadas
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-green-600">
                {limitInfo.current}
              </div>
              <div className="text-sm text-gray-500">
                Tipo: {limitInfo.accountType === 'multi' ? 'Multi-Unidades' : 'Simples'}
              </div>
            </div>
          </div>
          
          {!limitInfo.canCreate && (
            <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-yellow-800 text-sm">
                ⚠️ Limite de {limitInfo.max} unidades atingido. 
                Entre em contato com o administrador para aumentar o limite.
              </p>
            </div>
          )}
        </div>

        {/* Mensagens */}
        {successMessage && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
            {successMessage}
          </div>
        )}

        {errorMessage && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {errorMessage}
          </div>
        )}

        {/* Lista de Unidades */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            {currentUnits.length === 0 ? (
              <div className="text-center py-12">
                <div className="flex flex-col items-center space-y-3">
                  <div className="p-4 rounded-full bg-primary/10 w-fit">
                    <Building2 className="h-12 w-12 text-primary/60" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-foreground">
                      Nenhuma unidade encontrada
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Clique em "Nova Unidade" para começar
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/50">
                    <TableHead className="font-semibold text-foreground">Unidade</TableHead>
                    <TableHead className="font-semibold text-foreground">CNPJ</TableHead>
                    <TableHead className="font-semibold text-foreground">Tipo</TableHead>
                    <TableHead className="font-semibold text-foreground">Colaboradores</TableHead>
                    <TableHead className="w-[150px] font-semibold text-foreground">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentUnits.map((unit) => (
                    <TableRow key={unit.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="p-2 rounded-lg bg-primary/10">
                            <Building2 className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <div className="font-semibold text-foreground">
                              {unit.name}
                            </div>
                            {unit.address && (
                              <div className="text-sm text-muted-foreground">
                                <MapPin className="h-3 w-3 inline mr-1" />
                                {unit.address}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm font-medium">
                        {formatCNPJ(unit.cnpj)}
                      </TableCell>
                      <TableCell>
                        {unit.isMainUnit && (
                          <Badge variant="default" className="font-medium">
                            Matriz
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center space-x-1">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span>{unit.employees?.length || 0}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(unit)}
                            className="font-medium"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {!unit.isMainUnit && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive/80">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Tem certeza que deseja excluir a unidade "{unit.name}"?
                                    Esta ação não pode ser desfeita.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(unit)}>
                                    Excluir
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Paginação Melhorada - Estilo Employees */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
            {/* Informações da paginação */}
            <div className="text-sm text-muted-foreground">
              Mostrando {startIndex + 1} a {Math.min(endIndex, units.length)} de {units.length} registros
            </div>

            {/* Controles de paginação */}
            <div className="flex items-center gap-2">
              {/* Seletor de itens por página */}
              <div className="flex items-center gap-2 mr-4">
                <span className="text-sm text-muted-foreground">Itens por página:</span>
                <Select
                  value={itemsPerPage.toString()}
                  onValueChange={(value) => {
                    setItemsPerPage(parseInt(value));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Botões de navegação */}
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={goToPreviousPage}
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Button>

              {/* Números das páginas */}
              <div className="flex items-center gap-1">
                {(() => {
                  const pages = [];

                  // Lógica para mostrar páginas relevantes
                  let startPage = Math.max(1, currentPage - 2);
                  let endPage = Math.min(totalPages, currentPage + 2);

                  // Ajustar se estivermos no início ou fim
                  if (currentPage <= 3) {
                    endPage = Math.min(5, totalPages);
                  }
                  if (currentPage >= totalPages - 2) {
                    startPage = Math.max(1, totalPages - 4);
                  }

                  // Primeira página
                  if (startPage > 1) {
                    pages.push(
                      <Button
                        key={1}
                        variant={1 === currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(1)}
                        className="w-10"
                      >
                        1
                      </Button>
                    );
                    if (startPage > 2) {
                      pages.push(<span key="ellipsis1" className="px-2">...</span>);
                    }
                  }

                  // Páginas do meio
                  for (let i = startPage; i <= endPage; i++) {
                    pages.push(
                      <Button
                        key={i}
                        variant={i === currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(i)}
                        className="w-10"
                      >
                        {i}
                      </Button>
                    );
                  }

                  // Última página
                  if (endPage < totalPages) {
                    if (endPage < totalPages - 1) {
                      pages.push(<span key="ellipsis2" className="px-2">...</span>);
                    }
                    pages.push(
                      <Button
                        key={totalPages}
                        variant={totalPages === currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(totalPages)}
                        className="w-10"
                      >
                        {totalPages}
                      </Button>
                    );
                  }

                  return pages;
                })()}
              </div>

              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={goToNextPage}
              >
                Próxima
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Criação/Edição */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {editingUnit ? 'Editar Unidade' : 'Nova Unidade'}
            </DialogTitle>
            <DialogDescription>
              {editingUnit
                ? 'Atualize as informações da unidade.'
                : 'Preencha os dados para criar uma nova unidade.'
              }
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome da Unidade *</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                placeholder="Ex: Loja Centro, Filial Norte"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cnpj">CNPJ *</Label>
              <Input
                id="cnpj"
                name="cnpj"
                value={formData.cnpj}
                onChange={handleInputChange}
                required
                maxLength={18}
                placeholder="33.203.651/0001-38 ou 33203651000138"
              />
              <p className="text-xs text-gray-500">
                Aceita com ou sem formatação (pontos, barras e hífens)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Endereço Completo</Label>
              <Textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                rows={3}
                placeholder="Rua, número, bairro, cidade, CEP"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="(11) 99999-9999"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="contato@unidade.com"
              />
            </div>

            {!editingUnit && (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isMainUnit"
                  checked={formData.isMainUnit}
                  onCheckedChange={(checked) =>
                    setFormData(prev => ({ ...prev, isMainUnit: checked }))
                  }
                />
                <Label htmlFor="isMainUnit" className="text-sm">
                  Esta é a unidade principal (matriz)
                </Label>
              </div>
            )}

            {errorMessage && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseModal}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Salvando...' : (editingUnit ? 'Atualizar' : 'Criar')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UnitsManagement;
