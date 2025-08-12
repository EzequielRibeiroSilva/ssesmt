import React, { useState, useEffect } from 'react';
import api from '@/services/api';

const TrainingConfirmationStatus = ({ trainingId, className = "" }) => {
  const [confirmation, setConfirmation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (trainingId) {
      fetchConfirmation();
    }
  }, [trainingId]);

  const fetchConfirmation = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/confirmations/training/document/${trainingId}`);
      setConfirmation(response.data);
    } catch (error) {
      console.error('Erro ao buscar confirmação de treinamento:', error);
      setConfirmation({ found: false, confirmation: null });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={`bg-gray-50 p-3 rounded-lg ${className}`}>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-gray-300 rounded-full animate-pulse"></div>
          <span className="text-sm text-gray-500">Verificando confirmação...</span>
        </div>
      </div>
    );
  }

  if (!confirmation || !confirmation.found) {
    return (
      <div className={`text-sm text-gray-600 ${className}`}>
        <span className="font-semibold">Status:</span>{' '}
        <span className="text-yellow-600">Aguardando confirmação</span>
      </div>
    );
  }

  const { confirmation: conf } = confirmation;

  if (conf.status === 'confirmed' && conf.confirmationCode) {
    return (
      <div className={`text-sm text-gray-600 ${className}`}>
        <span className="font-semibold">Código de Confirmação:</span>{' '}
        <span className="text-green-600 font-mono">{conf.confirmationCode}</span>
      </div>
    );
  }

  if (conf.status === 'pending') {
    return (
      <div className={`text-sm text-gray-600 ${className}`}>
        <span className="font-semibold">Status:</span>{' '}
        <span className="text-yellow-600">Aguardando confirmação</span>
      </div>
    );
  }

  return (
    <div className={`text-sm text-gray-600 ${className}`}>
      <span className="font-semibold">Status:</span>{' '}
      <span className="text-red-600">Confirmação expirada</span>
    </div>
  );
};

export default TrainingConfirmationStatus;
