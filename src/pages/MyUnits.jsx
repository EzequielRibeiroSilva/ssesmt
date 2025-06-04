import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUnit } from '../context/UnitContext';
import { getAllUnits, createUnit, updateUnit, deleteUnit, getUserLimitInfo } from '../services/unit.service';

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { Building2, Plus, Edit, Trash2, MapPin } from "lucide-react";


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
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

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
      setErrorMessage('Erro ao carregar dados. Tente novamente.');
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
    setErrorMessage('');

    try {
      if (editingUnit) {
        await updateUnit(editingUnit.id, formData);
        showSuccessMessage('Unidade atualizada com sucesso!');
      } else {
        await createUnit(formData);
        showSuccessMessage('Unidade criada com sucesso!');
      }

      await loadData();
      await refreshUnits();
      handleCloseModal();
    } catch (error) {
      console.error('Erro ao salvar unidade:', error);
      setErrorMessage(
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
    if (!confirm(`Tem certeza que deseja excluir a unidade "${unit.name}"?`)) {
      return;
    }

    try {
      await deleteUnit(unit.id);
      showSuccessMessage('Unidade excluída com sucesso!');
      await loadData();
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

  if (loading) {
    return (
      <div className="max-w-[1366px] h-screen mx-auto">
        <div className="pt-20 px-4 flex justify-center items-center h-64">
          <div className="text-gray-600">Carregando...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1366px] h-screen mx-auto">

      <div className="pt-20 px-4">
        {/* Cabeçalho da página */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Minhas Unidades</h1>
            <p className="text-gray-600 mt-1">
              Gerencie as unidades da sua empresa
            </p>
          </div>
          
          {limitInfo?.canCreateMore && (
            <button
              onClick={() => setShowModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              ➕ Nova Unidade
            </button>
          )}
        </div>

        {/* Card de informações do plano */}
        {limitInfo && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">
                  {limitInfo.currentUnits}/{limitInfo.maxUnits}
                </div>
                <div className="text-sm text-gray-600">Unidades utilizadas</div>
              </div>
              
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">
                  {limitInfo.totalEmployees}
                </div>
                <div className="text-sm text-gray-600">Total de colaboradores</div>
              </div>
              
              <div className="text-center">
                <div className={`text-3xl font-bold ${
                  limitInfo.accountType === 'multi' ? 'text-purple-600' : 'text-gray-600'
                }`}>
                  {limitInfo.accountType === 'multi' ? 'Multi' : 'Simples'}
                </div>
                <div className="text-sm text-gray-600">Tipo de plano</div>
              </div>
            </div>
            
            {!limitInfo.canCreateMore && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-yellow-800 text-sm text-center">
                  ⚠️ Você atingiu o limite de {limitInfo.maxUnits} unidades do seu plano.
                  Entre em contato para fazer upgrade.
                </p>
              </div>
            )}
          </div>
        )}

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

        {/* Lista de unidades */}
        <div className="bg-white rounded-lg border border-gray-200">
          {units.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 text-6xl mb-4">🏢</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Nenhuma unidade cadastrada
              </h3>
              <p className="text-gray-600 mb-4">
                Comece criando sua primeira unidade para organizar seus colaboradores.
              </p>
              {limitInfo?.canCreateMore && (
                <button
                  onClick={() => setShowModal(true)}
                  className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
                >
                  Criar Primeira Unidade
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
              {units.map((unit) => (
                <div key={unit.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl">🏢</span>
                      <div>
                        <h3 className="font-medium text-gray-900">{unit.name}</h3>
                        {unit.isMainUnit && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Matriz
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-600 mb-4">
                    <div>
                      <strong>CNPJ:</strong> {unit.cnpj}
                    </div>
                    {unit.address && (
                      <div>
                        <strong>Endereço:</strong> {unit.address}
                      </div>
                    )}
                    {unit.phone && (
                      <div>
                        <strong>Telefone:</strong> {unit.phone}
                      </div>
                    )}
                    {unit.email && (
                      <div>
                        <strong>Email:</strong> {unit.email}
                      </div>
                    )}
                    <div>
                      <strong>Colaboradores:</strong> {unit.employees?.length || 0}
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEdit(unit)}
                      className="flex-1 bg-blue-500 text-white px-3 py-2 rounded text-sm hover:bg-blue-600"
                    >
                      ✏️ Editar
                    </button>
                    {!unit.isMainUnit && (
                      <button
                        onClick={() => handleDelete(unit)}
                        className="flex-1 bg-red-500 text-white px-3 py-2 rounded text-sm hover:bg-red-600"
                      >
                        🗑️ Excluir
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Criação/Edição */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingUnit ? 'Editar Unidade' : 'Nova Unidade'}
              </h3>
              
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nome da Unidade *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Ex: Loja Centro, Filial Norte"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CNPJ *
                  </label>
                  <input
                    type="text"
                    name="cnpj"
                    value={formData.cnpj}
                    onChange={handleInputChange}
                    required
                    maxLength="14"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="00000000000000"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Endereço Completo
                  </label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Rua, número, bairro, cidade, CEP"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Telefone
                  </label>
                  <input
                    type="text"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="contato@unidade.com"
                  />
                </div>

                {!editingUnit && (
                  <div className="mb-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        name="isMainUnit"
                        checked={formData.isMainUnit}
                        onChange={handleInputChange}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">
                        Esta é a unidade principal (matriz)
                      </span>
                    </label>
                  </div>
                )}

                {errorMessage && (
                  <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                    {errorMessage}
                  </div>
                )}

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700"
                  >
                    {editingUnit ? 'Atualizar' : 'Criar'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyUnits;
