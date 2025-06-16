import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import sectorService from '@/services/sector.service';

const SectorDialog = ({ open, onOpenChange, sectorData, onSaved }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Resetar formulário quando o dialog abrir/fechar
  useEffect(() => {
    if (open) {
      if (sectorData) {
        // Modo edição
        setFormData({
          name: sectorData.name || '',
          description: sectorData.description || ''
        });
      } else {
        // Modo criação
        setFormData({
          name: '',
          description: ''
        });
      }
    }
  }, [open, sectorData]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({
        title: "Erro",
        description: "Nome do setor é obrigatório",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      if (sectorData) {
        // Atualizar setor existente
        await sectorService.updateSector(sectorData.id, formData);
        toast({
          title: "Sucesso",
          description: "Setor atualizado com sucesso",
        });
      } else {
        // Criar novo setor
        await sectorService.createSector(formData);
        toast({
          title: "Sucesso",
          description: "Setor criado com sucesso",
        });
      }

      onSaved();
    } catch (error) {
      console.error('Erro ao salvar setor:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Não foi possível salvar o setor",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {sectorData ? 'Editar Setor' : 'Novo Setor'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome do Setor *</Label>
            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Ex: Produção, Administrativo, Manutenção"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Descrição detalhada do setor (opcional)"
              rows={3}
              disabled={loading}
            />
          </div>

          <DialogFooter className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
            >
              {loading ? 'Salvando...' : (sectorData ? 'Atualizar' : 'Criar')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SectorDialog;
