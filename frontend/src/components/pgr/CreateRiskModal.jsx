import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import api from "@/services/api";

const CreateRiskModal = ({ open, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Dados do formulário
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    tipo: ''
  });

  // Resetar formulário quando modal abre
  useEffect(() => {
    if (open) {
      setFormData({
        nome: '',
        descricao: '',
        tipo: ''
      });
    }
  }, [open]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      // Validações básicas
      if (!formData.nome.trim()) {
        toast({
          title: "Erro",
          description: "Nome do risco é obrigatório",
          variant: "destructive",
        });
        return;
      }

      if (!formData.tipo) {
        toast({
          title: "Erro",
          description: "Tipo do risco é obrigatório",
          variant: "destructive",
        });
        return;
      }

      // Criar risco via API
      const response = await api.post('/pgr/risks', {
        nome: formData.nome.trim(),
        descricao: formData.descricao.trim() || null,
        tipo: formData.tipo
      });

      toast({
        title: "Sucesso",
        description: "Risco criado com sucesso",
      });

      onSuccess(response.data);
      onClose();
    } catch (error) {
      console.error('Erro ao criar risco:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Não foi possível criar o risco",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <Card className="relative w-full max-w-md max-h-[90vh] overflow-y-auto mx-4">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Novo Risco
            </CardTitle>
            <CardDescription>
              Crie um novo risco para associar ao PGR
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="nome">Nome do Risco *</Label>
            <Input
              id="nome"
              value={formData.nome}
              onChange={(e) => handleInputChange('nome', e.target.value)}
              placeholder="Ex: Exposição a ruído contínuo"
              required
            />
          </div>

          <div>
            <Label htmlFor="tipo">Tipo do Risco *</Label>
            <Select value={formData.tipo} onValueChange={(value) => handleInputChange('tipo', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fisico">Físico</SelectItem>
                <SelectItem value="quimico">Químico</SelectItem>
                <SelectItem value="biologico">Biológico</SelectItem>
                <SelectItem value="ergonomico">Ergonômico</SelectItem>
                <SelectItem value="psicossocial">Psicossocial</SelectItem>
                <SelectItem value="acidente">Acidente</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="descricao">Descrição</Label>
            <Textarea
              id="descricao"
              value={formData.descricao}
              onChange={(e) => handleInputChange('descricao', e.target.value)}
              placeholder="Descreva detalhadamente o risco..."
              rows={3}
            />
          </div>

          {/* Botões */}
          <div className="flex items-center justify-end space-x-2 pt-4 border-t">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? "Criando..." : "Criar Risco"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CreateRiskModal;
