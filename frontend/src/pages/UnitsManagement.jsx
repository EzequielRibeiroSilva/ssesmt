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

// Icons
import { Building2, Plus, Edit, Trash2, MapPin, Phone, Mail, Users, AlertCircle } from "lucide-react";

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
        <div className="bg-white rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Unidade
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  CNPJ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Colaboradores
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {units.map((unit) => (
                <tr key={unit.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="mr-2">🏢</span>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {unit.name}
                        </div>
                        {unit.address && (
                          <div className="text-sm text-gray-500">
                            {unit.address}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">
                    {formatCNPJ(unit.cnpj)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {unit.isMainUnit && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Matriz
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {unit.employees?.length || 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleEdit(unit)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      ✏️ Editar
                    </button>
                    {!unit.isMainUnit && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-900">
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {units.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-500">Nenhuma unidade encontrada.</p>
            </div>
          )}
        </div>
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
