import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, GraduationCap, AlertCircle, Users, Calendar, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
import { trainingService, trainingUtils } from '@/services/training.service';
import TrainingDialog from '@/components/trainings/TrainingDialog';
import DeleteConfirmDialog from '@/components/ui/DeleteConfirmDialog';

const Trainings = () => {
  const [trainings, setTrainings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTraining, setEditingTraining] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [trainingToDelete, setTrainingToDelete] = useState(null);

  const { toast } = useToast();
  const { selectedUnit } = useUnit();
  const navigate = useNavigate();

  // Carregar treinamentos
  const loadTrainings = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }
      
      const response = await trainingService.getAll(params);
      setTrainings(response.data || []);
    } catch (error) {
      console.error('Erro ao carregar treinamentos:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar treinamentos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrainings();
  }, [selectedUnit]);

  // Filtrar treinamentos
  const filteredTrainings = trainings.filter(training => {
    const matchesSearch = training.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         training.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         training.normativeReference?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = !selectedCategory || training.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  // Criar novo treinamento
  const handleCreateTraining = () => {
    setEditingTraining(null);
    setIsDialogOpen(true);
  };

  // Editar treinamento
  const handleEditTraining = (training) => {
    setEditingTraining(training);
    setIsDialogOpen(true);
  };

  // Salvar treinamento
  const handleSaveTraining = async (data) => {
    try {
      if (editingTraining) {
        await trainingService.update(editingTraining.id, data);
        toast({
          title: "Sucesso",
          description: "Treinamento atualizado com sucesso",
        });
      } else {
        await trainingService.create(data);
        toast({
          title: "Sucesso",
          description: "Treinamento criado com sucesso",
        });
      }
      
      setIsDialogOpen(false);
      setEditingTraining(null);
      loadTrainings();
    } catch (error) {
      console.error('Erro ao salvar treinamento:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao salvar treinamento",
        variant: "destructive",
      });
    }
  };

  // Confirmar exclusão
  const handleDeleteClick = (training) => {
    setTrainingToDelete(training);
    setDeleteDialogOpen(true);
  };

  // Deletar treinamento
  const handleDeleteTraining = async () => {
    try {
      await trainingService.delete(trainingToDelete.id);
      toast({
        title: "Sucesso",
        description: "Treinamento excluído com sucesso",
      });
      
      setDeleteDialogOpen(false);
      setTrainingToDelete(null);
      loadTrainings();
    } catch (error) {
      console.error('Erro ao excluir treinamento:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao excluir treinamento",
        variant: "destructive",
      });
    }
  };

  // Obter variante do badge para categoria
  const getCategoryBadgeVariant = (category) => {
    switch (category) {
      case 'EPI':
        return 'default';
      case 'SEGURANCA':
        return 'destructive';
      case 'SAUDE':
        return 'secondary';
      case 'AMBIENTAL':
        return 'outline';
      case 'OPERACIONAL':
        return 'default';
      default:
        return 'secondary';
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Carregando treinamentos...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Treinamentos</h1>
          <p className="text-muted-foreground">
            Gerencie os treinamentos de segurança e saúde ocupacional
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => navigate('/training-deliveries')}
            className="w-full sm:w-auto"
          >
            <FileText className="mr-2 h-4 w-4" />
            Realizações
          </Button>
          <Button onClick={handleCreateTraining} className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Novo Treinamento
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Buscar por nome, descrição ou referência normativa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 border border-input bg-background rounded-md text-sm"
        >
          <option value="">Todas as categorias</option>
          <option value="EPI">EPI</option>
          <option value="SEGURANCA">Segurança</option>
          <option value="SAUDE">Saúde</option>
          <option value="AMBIENTAL">Ambiental</option>
          <option value="OPERACIONAL">Operacional</option>
          <option value="OUTROS">Outros</option>
        </select>
      </div>

      {/* Lista de Treinamentos */}
      {filteredTrainings.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <GraduationCap className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum treinamento encontrado</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm || selectedCategory
                ? "Tente ajustar os filtros de busca"
                : "Comece criando seu primeiro treinamento"}
            </p>
            {!searchTerm && !selectedCategory && (
              <Button onClick={handleCreateTraining}>
                <Plus className="mr-2 h-4 w-4" />
                Criar Primeiro Treinamento
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTrainings.map((training) => (
            <Card key={training.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{training.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {training.description || 'Sem descrição'}
                    </CardDescription>
                  </div>
                  <Badge variant={getCategoryBadgeVariant(training.category)}>
                    {trainingUtils.formatCategory(training.category)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* Informações básicas */}
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center">
                      <Calendar className="mr-1 h-4 w-4" />
                      Validade: {training.defaultValidityMonths} meses
                    </div>
                    <div className="flex items-center">
                      <Users className="mr-1 h-4 w-4" />
                      {training.deliveryCount || 0} realizações
                    </div>
                  </div>

                  {/* Referência normativa */}
                  {training.normativeReference && (
                    <div className="text-sm">
                      <span className="font-medium">Ref. Normativa:</span> {training.normativeReference}
                    </div>
                  )}

                  {/* Requisitos */}
                  <div className="flex gap-2">
                    {training.requiresCertificate && (
                      <Badge variant="outline" className="text-xs">
                        Certificado
                      </Badge>
                    )}
                    {training.requiresSignature && (
                      <Badge variant="outline" className="text-xs">
                        Assinatura
                      </Badge>
                    )}
                  </div>

                  {/* Ações */}
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditTraining(training)}
                      className="flex-1"
                    >
                      <Edit className="mr-1 h-3 w-3" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(training)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialogs */}
      <TrainingDialog
        isOpen={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
          setEditingTraining(null);
        }}
        onSave={handleSaveTraining}
        training={editingTraining}
      />

      <DeleteConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setTrainingToDelete(null);
        }}
        onConfirm={handleDeleteTraining}
        title="Excluir Treinamento"
        description={`Tem certeza que deseja excluir o treinamento "${trainingToDelete?.name}"? Esta ação não pode ser desfeita.`}
      />
    </div>
  );
};

export default Trainings;
