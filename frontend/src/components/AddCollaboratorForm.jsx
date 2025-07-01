import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useUnit } from "@/context/UnitContext";
import api from "@/services/api";

const AddCollaboratorForm = ({
  isOpen,
  onClose,
  onSave,
  formData,
  setFormData,
  clearForm,
  isSubmitting = false,
}) => {
  const { units, isMultiUnit, selectedUnit } = useUnit();
  const [functions, setFunctions] = useState([]);
  const [loadingFunctions, setLoadingFunctions] = useState(false);
  const [sectors, setSectors] = useState([]);
  const [loadingSectors, setLoadingSectors] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSelectChange = (name, value) => {
    // Tratar "none" como null para functionId
    const processedValue = (name === 'functionId' && value === 'none') ? null : value;

    setFormData({
      ...formData,
      [name]: processedValue,
    });
  };

  const handleCheckboxChange = (name, checked) => {
    setFormData({
      ...formData,
      [name]: checked,
    });
  };

  // Carregar funções disponíveis (filtradas por setor se selecionado)
  const loadFunctions = async (sectorId = null) => {
    try {
      setLoadingFunctions(true);
      let response;

      if (sectorId && sectorId !== 'none') {
        // Carregar funções do setor específico
        response = await api.get(`/functions/by-sector/${sectorId}`);
      } else {
        // Carregar todas as funções
        response = await api.get('/functions');
      }

      setFunctions(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar funções:', error);
      setFunctions([]);
    } finally {
      setLoadingFunctions(false);
    }
  };

  // Carregar setores disponíveis
  const loadSectors = async () => {
    try {
      setLoadingSectors(true);
      const response = await api.get('/sectors');
      setSectors(response.data.data || []);
    } catch (error) {
      console.error('Erro ao carregar setores:', error);
      setSectors([]);
    } finally {
      setLoadingSectors(false);
    }
  };

  // Carregar funções e setores quando o dialog abrir
  useEffect(() => {
    if (isOpen) {
      loadFunctions();
      loadSectors();
    }
  }, [isOpen]);

  // Recarregar funções quando o setor mudar
  useEffect(() => {
    if (isOpen && formData.sectorId) {
      loadFunctions(formData.sectorId);
      // Limpar função selecionada quando mudar de setor
      if (formData.functionId && formData.functionId !== 'none') {
        setFormData(prev => ({
          ...prev,
          functionId: 'none'
        }));
      }
    }
  }, [formData.sectorId, isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]" aria-describedby="add-collaborator-description">
        <DialogHeader>
          <DialogTitle>Adicionar Colaborador</DialogTitle>
          <DialogDescription id="add-collaborator-description">
            Preencha as informações para cadastrar um novo colaborador no sistema.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSave} className="space-y-4">
          {/* 1. Nome - Identificação principal do colaborador */}
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* 2. CPF - Documento fundamental para identificação legal */}
          <div className="space-y-2">
            <Label htmlFor="cpf">CPF *</Label>
            <Input
              id="cpf"
              name="cpf"
              type="text"
              value={formData.cpf}
              onChange={handleInputChange}
              placeholder="000.000.000-00"
              required
            />
            <p className="text-xs text-muted-foreground">
              CPF do colaborador para identificação legal
            </p>
          </div>

          {/* 3. Matrícula - Identificador interno da empresa */}
          <div className="space-y-2">
            <Label htmlFor="matricula">Matrícula</Label>
            <Input
              id="matricula"
              name="matricula"
              value={formData.matricula}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* 4. Status - Situação atual do vínculo */}
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select value={formData.status} onValueChange={(value) => handleSelectChange("status", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ativo">Ativo</SelectItem>
                <SelectItem value="afastado">Afastado</SelectItem>
                <SelectItem value="desligado">Desligado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 5. Unidade - Local onde o colaborador está alocado */}
          {isMultiUnit && units.length > 1 ? (
            <div className="space-y-2">
              <Label htmlFor="unitId">Unidade</Label>
              <Select value={formData.unitId || ""} onValueChange={(value) => handleSelectChange("unitId", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a unidade" />
                </SelectTrigger>
                <SelectContent>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      <div className="flex items-center space-x-2">
                        <span>{unit.name}</span>
                        {unit.isMainUnit && (
                          <span className="text-xs text-muted-foreground">(Matriz)</span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : selectedUnit && (
            <div className="space-y-2">
              <Label htmlFor="unitId">Unidade</Label>
              <div className="flex items-center space-x-2 p-3 bg-muted rounded-md">
                <span className="font-medium">{selectedUnit.name}</span>
                {selectedUnit.isMainUnit && (
                  <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">(Matriz)</span>
                )}
                <span className="text-xs text-muted-foreground ml-auto">Pré-selecionada</span>
              </div>
            </div>
          )}

          {/* 6. Setor - Agrupamento interno */}
          <div className="space-y-2">
            <Label htmlFor="sectorId">Setor</Label>
            {loadingSectors ? (
              <div className="flex items-center space-x-2 py-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm text-muted-foreground">Carregando setores...</span>
              </div>
            ) : (
              <Select
                value={formData.sectorId || "none"}
                onValueChange={(value) => handleSelectChange("sectorId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o setor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem setor específico</SelectItem>
                  {sectors.map((sector) => (
                    <SelectItem key={sector.id} value={sector.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{sector.name}</span>
                        {sector.description && (
                          <span className="text-xs text-muted-foreground ml-2">
                            {sector.description}
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* 7. Função - Cargo ocupado (depende do setor) */}
          <div className="space-y-2">
            <Label htmlFor="functionId">Função</Label>
            {loadingFunctions ? (
              <div className="flex items-center space-x-2 py-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm text-muted-foreground">Carregando funções...</span>
              </div>
            ) : (
              <Select
                value={formData.functionId || "none"}
                onValueChange={(value) => handleSelectChange("functionId", value)}
                disabled={!formData.sectorId || formData.sectorId === 'none'}
              >
                <SelectTrigger>
                  <SelectValue placeholder={
                    !formData.sectorId || formData.sectorId === 'none'
                      ? "Selecione um setor primeiro"
                      : functions.length === 0
                        ? "Nenhuma função encontrada para este setor"
                        : "Selecione a função"
                  } />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem função específica</SelectItem>
                  {functions.map((func) => (
                    <SelectItem key={func.id} value={func.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{func.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          {func.riskLevel} risco
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {(!formData.sectorId || formData.sectorId === 'none') && (
              <p className="text-xs text-muted-foreground">
                💡 Selecione um setor para ver apenas as funções relacionadas
              </p>
            )}
            {formData.sectorId && formData.sectorId !== 'none' && functions.length === 0 && !loadingFunctions && (
              <p className="text-xs text-yellow-600">
                ⚠️ Este setor não possui funções cadastradas
              </p>
            )}
          </div>

          {/* 8. Pessoa com Deficiência (PCD) - Relevante para laudos e tipo de EPI */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isPcd"
                checked={formData.isPcd || false}
                onCheckedChange={(checked) => handleCheckboxChange("isPcd", checked)}
              />
              <Label htmlFor="isPcd" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Pessoa com Deficiência (PCD)
              </Label>
            </div>
            <p className="text-xs text-muted-foreground">
              Marque esta opção se o colaborador é PCD. Isso pode afetar os requisitos de EPIs conforme laudos médicos.
            </p>
          </div>

          {/* 9. Admissão - Data de entrada na empresa */}
          <div className="space-y-2">
            <Label htmlFor="admissao">Admissão</Label>
            <Input
              id="admissao"
              type="date"
              name="admissao"
              value={formData.admissao}
              onChange={handleInputChange}
              required
            />
          </div>

          {/* 10. Email Pessoal - Para comunicações externas */}
          <div className="space-y-2">
            <Label htmlFor="email">Email Pessoal *</Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="funcionario@email.com"
              required
            />
            <p className="text-xs text-muted-foreground">
              Email pessoal do colaborador para confirmações de EPI e treinamentos
            </p>
          </div>
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={clearForm}
              disabled={isSubmitting}
            >
              Limpar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Fechar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

AddCollaboratorForm.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired,
  clearForm: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool,
};

export default AddCollaboratorForm;
