import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUnit } from '../context/UnitContext';
import { getAllUnits, createUnit, updateUnit, deleteUnit, getUserLimitInfo } from '../services/unit.service';
import { toast } from "sonner";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

// Icons
import { Building2, Plus, Edit, Trash2, MapPin, Phone, Mail, Users } from "lucide-react";

// Utils
import { formatCNPJ, unformatCNPJ } from '@/utils/formatters';


const MyUnits = () => {
  const { user } = useAuth();
  const { refreshUnits } = useUnit();
  const [units, setUnits] = useState([]);
  const [limitInfo, setLimitInfo] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    cnpj: '',
    address: '',
    phone: '',
    email: '',
    isMainUnit: false
  });


  // Carregar dados iniciais
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [unitsData, limitData] = await Promise.all([
        getAllUnits(),
        getUserLimitInfo()
      ]);
      
      setUnits(unitsData);
      setLimitInfo(limitData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Preparar dados com CNPJ sem formatação
      const unitData = {
        ...formData,
        cnpj: unformatCNPJ(formData.cnpj)
      };

      if (editingUnit) {
        await updateUnit(editingUnit.id, unitData);
        toast.success('Unidade atualizada com sucesso!');
      } else {
        await createUnit(unitData);
        toast.success('Unidade criada com sucesso!');
      }

      await loadData();
      await refreshUnits();
      handleCloseModal();
    } catch (error) {
      console.error('Erro ao salvar unidade:', error);
      toast.error(
        error.response?.data?.message ||
        'Erro ao salvar unidade. Verifique os dados e tente novamente.'
      );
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
      toast.success('Unidade excluída com sucesso!');
      await loadData();
      await refreshUnits();
    } catch (error) {
      console.error('Erro ao excluir unidade:', error);
      toast.error(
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
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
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
      <div className="space-y-4">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Building2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Minhas Unidades
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {units.length} {units.length === 1 ? 'unidade cadastrada' : 'unidades cadastradas'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Gerencie as unidades da sua empresa
            </p>
          </div>

          {limitInfo?.canCreateMore && (
            <Button
              className="w-full lg:w-auto flex items-center justify-center space-x-2 font-medium"
              onClick={() => setShowModal(true)}
            >
              <Plus className="h-4 w-4" />
              <span>Nova Unidade</span>
            </Button>
          )}
        </div>
      </div>

      {/* Card de informações do plano - Design Minimalista */}
      {limitInfo && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl font-semibold">Informações do Plano</CardTitle>
            <CardDescription className="text-muted-foreground">
              Resumo do uso atual da sua conta
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 rounded-xl bg-primary/5">
                <div className="text-3xl font-bold tracking-tight text-primary">
                  {limitInfo.currentUnits}/{limitInfo.maxUnits}
                </div>
                <div className="text-sm font-medium text-muted-foreground mt-1">Unidades utilizadas</div>
              </div>

              <div className="text-center p-4 rounded-xl bg-primary/5">
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {limitInfo.totalEmployees}
                </div>
                <div className="text-sm font-medium text-muted-foreground mt-1">Total de colaboradores</div>
              </div>

              <div className="text-center p-4 rounded-xl bg-primary/5">
                <div className={`text-3xl font-bold tracking-tight ${
                  limitInfo.accountType === 'multi' ? 'text-primary' : 'text-muted-foreground'
                }`}>
                  {limitInfo.accountType === 'multi' ? 'Multi' : 'Simples'}
                </div>
                <div className="text-sm font-medium text-muted-foreground mt-1">Tipo de plano</div>
              </div>
            </div>

            {!limitInfo.canCreateMore && (
              <div className="mt-6 p-4 bg-muted/30 border border-muted rounded-xl">
                <p className="text-sm font-medium text-muted-foreground text-center">
                  Você atingiu o limite de {limitInfo.maxUnits} unidades do seu plano.
                  Entre em contato para fazer upgrade.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Lista de unidades - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          {units.length === 0 ? (
            <div className="text-center py-12">
              <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                <Building2 className="h-12 w-12 text-primary/60" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Nenhuma unidade cadastrada
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Comece criando sua primeira unidade para organizar seus colaboradores.
              </p>
              {limitInfo?.canCreateMore && (
                <Button onClick={() => setShowModal(true)} className="font-medium">
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Primeira Unidade
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {units.map((unit) => (
                <Card key={unit.id} className="border-0 shadow-sm hover:shadow-md transition-all duration-200">
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <Building2 className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg font-semibold text-foreground">{unit.name}</CardTitle>
                          {unit.isMainUnit && (
                            <Badge variant="secondary" className="mt-1 font-medium">
                              Matriz
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-0">
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-muted-foreground">CNPJ:</span>
                        <span className="font-mono text-foreground">{formatCNPJ(unit.cnpj)}</span>
                      </div>
                      {unit.address && (
                        <div className="flex items-start space-x-2">
                          <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                          <span className="text-muted-foreground text-xs">{unit.address}</span>
                        </div>
                      )}
                      {unit.phone && (
                        <div className="flex items-center space-x-2">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground text-xs">{unit.phone}</span>
                        </div>
                      )}
                      {unit.email && (
                        <div className="flex items-center space-x-2">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground text-xs">{unit.email}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-2 border-t border-border/50">
                        <div className="flex items-center space-x-2">
                          <Users className="h-4 w-4 text-primary" />
                          <span className="text-sm font-medium text-foreground">
                            {unit.employees?.length || 0} colaboradores
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex space-x-3 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 font-medium"
                        onClick={() => handleEdit(unit)}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Editar
                      </Button>

                      {!unit.isMainUnit && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm" className="flex-1 font-medium">
                              <Trash2 className="h-4 w-4 mr-1" />
                              Excluir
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
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal do formulário */}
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

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseModal}>
                Cancelar
              </Button>
              <Button type="submit">
                {editingUnit ? 'Atualizar' : 'Criar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default MyUnits;
