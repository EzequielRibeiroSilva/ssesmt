// Versão de debug simplificada para testar o handleSubmit
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import pcmsoService from "@/services/pcmso.service";

const CreatePCMSOModalDebug = ({ open, onClose, onSuccess, pgr }) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmitDebug = async () => {
    console.log('🚀 [DEBUG] handleSubmit chamado!');
    
    try {
      setLoading(true);
      
      // Dados mínimos para teste
      const pcmsoData = {
        pgrId: pgr?.id || 14,
        identificador: `PCMSO-DEBUG-${Date.now().toString().slice(-6)}`,
        dataElaboracao: new Date().toISOString().split('T')[0],
        dataValidade: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        responsavelTecnico: 'Dr. Debug',
        cargoResponsavel: 'Médico do Trabalho',
        crmResponsavel: '12345',
        observacoes: 'PCMSO de debug',
        dataProximaRevisao: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        totalColaboradores: 10,
        periodicidadeExames: 'anual',
        examsPorSetor: {},
        examsPorFuncao: {}
      };

      console.log('📤 [DEBUG] Enviando dados:', pcmsoData);

      const response = await pcmsoService.createPCMSO(pcmsoData);
      
      console.log('📥 [DEBUG] Resposta:', response);

      if (response.success) {
        toast({
          title: "Sucesso",
          description: `PCMSO ${response.data.identificador} criado com sucesso`,
        });
        
        if (onSuccess) {
          onSuccess(response.data);
        }
        
        onClose();
      }
    } catch (error) {
      console.error('❌ [DEBUG] Erro:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao criar PCMSO",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white p-6 rounded-lg shadow-lg">
        <h2 className="text-lg font-semibold mb-4">Debug PCMSO Creation</h2>
        <p className="mb-4">PGR: {pgr?.identificador || 'N/A'}</p>
        <div className="flex gap-2">
          <Button onClick={handleSubmitDebug} disabled={loading}>
            {loading ? "Criando..." : "Criar PCMSO Debug"}
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CreatePCMSOModalDebug;
