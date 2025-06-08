import React, { useState, useEffect } from 'react';
import {
  Shield,
  TrendingUp,
  MapPin,
  Clock,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  PieChart,
  Calendar,
  Download,
  RefreshCw
} from 'lucide-react';
import { useUnit } from '../context/UnitContext';
import enhancedSignatureService from '../services/enhancedSignatureService';
import SignatureDetailsModal from './SignatureDetailsModal';

const SignatureDashboard = ({ className = '' }) => {
  const { selectedUnit, isMultiUnit } = useUnit();
  const [stats, setStats] = useState(null);
  const [recentSignatures, setRecentSignatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState(30);
  const [selectedSignature, setSelectedSignature] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    // Para contas simples, selectedUnit pode ser null, mas ainda assim devemos carregar
    // Para contas multi-unidades, aguardar selectedUnit ser definido
    if (selectedUnit || !isMultiUnit) {
      loadDashboardData();
    }
  }, [selectedPeriod, selectedUnit, isMultiUnit]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Carregar estatísticas filtradas por unidade
      const statsData = await enhancedSignatureService.getSignatureStats(selectedPeriod, selectedUnit?.id);
      setStats(statsData.data);

      // Simular dados de assinaturas recentes (substituir por API real)
      const mockRecentSignatures = [
        {
          id: 'sig-001',
          employeeName: 'João Silva',
          documentType: 'EPI Delivery',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
          status: 'verified',
          confidenceScore: 95,
          hasLocation: true
        },
        {
          id: 'sig-002',
          employeeName: 'Maria Santos',
          documentType: 'EPI Return',
          timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000),
          status: 'verified',
          confidenceScore: 88,
          hasLocation: true
        },
        {
          id: 'sig-003',
          employeeName: 'Pedro Costa',
          documentType: 'EPI Delivery',
          timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          status: 'suspicious',
          confidenceScore: 65,
          hasLocation: false
        }
      ];
      setRecentSignatures(mockRecentSignatures);

    } catch (error) {
      console.error('❌ Erro ao carregar dashboard:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewSignature = (signatureId) => {
    setSelectedSignature(signatureId);
    setShowDetailsModal(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified': return 'text-green-600 bg-green-100';
      case 'suspicious': return 'text-amber-600 bg-amber-100';
      case 'tampered': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'verified': return CheckCircle;
      case 'suspicious': return AlertTriangle;
      case 'tampered': return AlertTriangle;
      default: return Shield;
    }
  };

  const formatTimestamp = (timestamp) => {
    return timestamp.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center py-12 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Carregando dashboard...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <AlertTriangle className="w-12 h-12 mx-auto text-red-500 mb-4" />
        <p className="text-red-600 mb-4">{error}</p>
        <button
          onClick={loadDashboardData}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Tentar Novamente
        </button>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard de Assinaturas</h2>
          <div className="flex items-center space-x-2">
            <p className="text-gray-600">Monitoramento e análise de assinaturas digitais avançadas</p>
            {selectedUnit && (
              <span className="text-sm text-gray-500">
                • {isMultiUnit ? `Unidade: ${selectedUnit.name}` : selectedUnit.name}
                {selectedUnit.isMainUnit && (
                  <span className="ml-1 text-xs bg-green-100 text-green-800 px-1 rounded">
                    Matriz
                  </span>
                )}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Seletor de período */}
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(Number(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
            <option value={90}>Últimos 90 dias</option>
          </select>
          
          <button
            onClick={loadDashboardData}
            disabled={loading}
            className="flex items-center px-3 py-2 bg-[#1F4842] text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>
      </div>

      {/* Cards de estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Shield className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total de Assinaturas</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.total_signatures || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Verificadas</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.verified_signatures || 0}</p>
              <p className="text-xs text-green-600">
                {stats?.verification_rate ? `${stats.verification_rate}%` : '0%'} de taxa
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center">
            <div className="p-2 bg-amber-100 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Suspeitas</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.suspicious_signatures || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <MapPin className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Com Localização</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.with_location || 0}</p>
              <p className="text-xs text-purple-600">
                {stats?.location_rate ? `${stats.location_rate}%` : '0%'} de cobertura
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Gráficos e tabelas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assinaturas recentes */}
        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Assinaturas Recentes</h3>
            <button className="text-sm text-blue-600 hover:text-blue-800">
              Ver todas
            </button>
          </div>
          
          <div className="space-y-3">
            {recentSignatures.map((signature) => {
              const StatusIcon = getStatusIcon(signature.status);
              return (
                <div key={signature.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`p-1 rounded ${getStatusColor(signature.status)}`}>
                      <StatusIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{signature.employeeName}</p>
                      <p className="text-sm text-gray-600">{signature.documentType}</p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-sm text-gray-900">{signature.confidenceScore}%</p>
                    <p className="text-xs text-gray-500">{formatTimestamp(signature.timestamp)}</p>
                    <button
                      onClick={() => handleViewSignature(signature.id)}
                      className="text-xs text-blue-600 hover:text-blue-800 mt-1"
                    >
                      Ver detalhes
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Métricas de qualidade */}
        <div className="bg-white p-6 rounded-lg shadow border">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Métricas de Qualidade</h3>
          
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Score Médio de Confiança</span>
                <span className="font-medium">{stats?.average_confidence || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full" 
                  style={{ width: `${stats?.average_confidence || 0}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Taxa de Verificação</span>
                <span className="font-medium">{stats?.verification_rate || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-600 h-2 rounded-full" 
                  style={{ width: `${stats?.verification_rate || 0}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Cobertura de Localização</span>
                <span className="font-medium">{stats?.location_rate || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-purple-600 h-2 rounded-full" 
                  style={{ width: `${stats?.location_rate || 0}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de detalhes */}
      <SignatureDetailsModal
        signatureId={selectedSignature}
        isOpen={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedSignature(null);
        }}
      />
    </div>
  );
};

export default SignatureDashboard;
