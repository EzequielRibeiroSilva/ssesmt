import React, { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
import api from '@/services/api';
import DigitalConfirmationsTabs from '@/components/confirmations/DigitalConfirmationsTabs';

const DigitalConfirmations = () => {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    expired: 0
  });
  const [confirmations, setConfirmations] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { selectedUnit } = useUnit();

  // Carregar dados
  const loadData = async () => {
    try {
      setLoading(true);
      const params = {};

      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      // Carregar confirmações e estatísticas em paralelo
      const [confirmationsResponse, statsResponse] = await Promise.all([
        api.get('/confirmations', { params }),
        api.get('/confirmations/stats', { params })
      ]);

      setConfirmations(confirmationsResponse.data.data || []);
      setStats(statsResponse.data.data || {
        total: 0,
        pending: 0,
        confirmed: 0,
        expired: 0
      });
    } catch (error) {
      console.error('❌ Erro ao carregar dados:', error);
      setConfirmations([]);
    } finally {
      setLoading(false);
    }
  };

  // Reenviar confirmação
  const handleResend = async (confirmationId) => {
    try {
      const response = await api.post(`/confirmations/${confirmationId}/resend`);

      if (response.data.success) {
        toast({
          title: "WhatsApp reenviado!",
          description: "WhatsApp de confirmação foi reenviado com sucesso",
        });
        // Recarregar dados
        loadData();
      }
    } catch (error) {
      console.error('Erro ao reenviar confirmação:', error);
      toast({
        title: "Erro",
        description: "Erro ao reenviar WhatsApp de confirmação",
        variant: "destructive",
      });
    }
  };

  // Carregar dados ao montar componente
  useEffect(() => {
    loadData();
  }, [selectedUnit]);

  return (
    <DigitalConfirmationsTabs
      confirmations={confirmations}
      stats={stats}
      loading={loading}
      onRefresh={loadData}
      onResend={handleResend}
    />
  );
};

export default DigitalConfirmations;
