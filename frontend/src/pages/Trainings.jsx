import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, GraduationCap, AlertCircle, Users, Calendar, FileText, CheckCircle } from 'lucide-react';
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
    <div className="space-y-8">
      {/* Header - Design Minimalista */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <GraduationCap className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Treinamentos
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {trainings.length} {trainings.length === 1 ? 'treinamento cadastrado' : 'treinamentos cadastrados'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Gerencie os treinamentos de segurança e saúde ocupacional
            </p>
          </div>

          <div className="flex flex-col space-y-2 lg:flex-row lg:space-y-0 lg:space-x-3">
            <Button
              variant="outline"
              onClick={() => navigate('/training-deliveries')}
              className="w-full lg:w-auto font-medium"
            >
              <FileText className="mr-2 h-4 w-4" />
              Realizações
            </Button>

            <Button onClick={handleCreateTraining} className="w-full lg:w-auto font-medium">
              <Plus className="mr-2 h-4 w-4" />
              Novo Treinamento
            </Button>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="w-full max-w-md">
            <Input
              placeholder="Buscar treinamentos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full lg:w-[320px]"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border border-input bg-background rounded-md text-sm font-medium"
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
      </div>

      {/* Lista de Treinamentos */}
      {filteredTrainings.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="p-4 rounded-full bg-primary/10 w-fit mb-4">
              <GraduationCap className="h-12 w-12 text-primary/60" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-semibold text-foreground mb-2">Nenhum treinamento encontrado</h3>
              <p className="text-sm text-muted-foreground mb-6">
                {searchTerm || selectedCategory
                  ? "Tente ajustar os filtros de busca"
                  : "Comece criando seu primeiro treinamento"}
              </p>
              {!searchTerm && !selectedCategory && (
                <Button onClick={handleCreateTraining} className="font-medium">
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Primeiro Treinamento
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredTrainings.map((training) => (
            <Card key={training.id} className="border-0 shadow-sm hover:shadow-md transition-all duration-200">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold text-foreground">{training.name}</CardTitle>
                    <CardDescription className="mt-1 text-muted-foreground">
                      {training.description || 'Sem descrição'}
                    </CardDescription>
                  </div>
                  <Badge variant={getCategoryBadgeVariant(training.category)} className="font-medium">
                    {trainingUtils.formatCategory(training.category)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Informações básicas */}
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 rounded-md bg-primary/10">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span className="font-medium text-foreground">
                      {training.defaultValidityMonths} meses
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 rounded-md bg-primary/10">
                      <Users className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span className="font-medium text-foreground">
                      {training.deliveryCount || 0} realizaç{training.deliveryCount !== 1 ? 'ões' : 'ão'}
                    </span>
                  </div>
                </div>

                {/* Referência normativa */}
                {training.normativeReference && (
                  <div className="text-sm bg-muted/30 p-2 rounded-md">
                    <span className="font-medium text-muted-foreground">Ref. Normativa:</span>
                    <span className="ml-1 text-foreground">{training.normativeReference}</span>
                  </div>
                )}

                {/* Requisitos */}
                <div className="flex gap-2">
                  {training.requiresCertificate && (
                    <Badge variant="outline" className="text-xs font-medium">
                      Certificado
                    </Badge>
                  )}
                  {training.requiresSignature && (
                    <Badge variant="outline" className="text-xs font-medium">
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
                    className="flex-1 font-medium"
                  >
                    <Edit className="mr-1 h-3 w-3" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteClick(training)}
                    className="text-destructive hover:text-destructive font-medium"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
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
