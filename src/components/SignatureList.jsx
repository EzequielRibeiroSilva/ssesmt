import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Eye, 
  Download, 
  Shield, 
  MapPin, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  ChevronDown,
  Calendar
} from 'lucide-react';
import enhancedSignatureService from '../services/enhancedSignatureService';
import SignatureDetailsModal from './SignatureDetailsModal';

const SignatureList = ({ 
  employeeId = null, 
  documentId = null,
  className = '' 
}) => {
  const [signatures, setSignatures] = useState([]);
  const [filteredSignatures, setFilteredSignatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSignature, setSelectedSignature] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadSignatures();
  }, [employeeId, documentId]);

  useEffect(() => {
    applyFilters();
  }, [signatures, searchTerm, statusFilter, dateFilter, locationFilter]);

  const loadSignatures = async () => {
    try {
      setLoading(true);
      setError(null);

      let signaturesData;
      
      if (employeeId) {
        signaturesData = await enhancedSignatureService.getEmployeeSignatures(employeeId);
      } else if (documentId) {
        signaturesData = await enhancedSignatureService.getDocumentSignatures(documentId);
      } else {
        // Simular dados para demonstração
        signaturesData = {
          data: [
            {
              id: 'sig-001',
              employee: { name: 'João Silva', matricula: '001' },
              document: { type: 'EPI Delivery', id: 'doc-001' },
              timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
              status: 'verified',
              confidenceScore: 95,
              geolocation: {
                coordinates: { latitude: -23.5505, longitude: -46.6333, accuracy: 10 },
                validation: { within_work_area: true }
              },
              verificationCount: 1
            },
            {
              id: 'sig-002',
              employee: { name: 'Maria Santos', matricula: '002' },
              document: { type: 'EPI Return', id: 'doc-002' },
              timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000),
              status: 'verified',
              confidenceScore: 88,
              geolocation: {
                coordinates: { latitude: -23.5515, longitude: -46.6343, accuracy: 15 },
                validation: { within_work_area: true }
              },
              verificationCount: 2
            },
            {
              id: 'sig-003',
              employee: { name: 'Pedro Costa', matricula: '003' },
              document: { type: 'EPI Delivery', id: 'doc-003' },
              timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
              status: 'suspicious',
              confidenceScore: 65,
              geolocation: null,
              verificationCount: 3
            }
          ]
        };
      }
      
      setSignatures(signaturesData.data || []);
    } catch (error) {
      console.error('❌ Erro ao carregar assinaturas:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...signatures];

    // Filtro de busca
    if (searchTerm) {
      filtered = filtered.filter(sig => 
        sig.employee?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sig.employee?.matricula?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sig.document?.type?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filtro de status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(sig => sig.status === statusFilter);
    }

    // Filtro de data
    if (dateFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      
      switch (dateFilter) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          filtered = filtered.filter(sig => new Date(sig.timestamp) >= filterDate);
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          filtered = filtered.filter(sig => new Date(sig.timestamp) >= filterDate);
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          filtered = filtered.filter(sig => new Date(sig.timestamp) >= filterDate);
          break;
      }
    }

    // Filtro de localização
    if (locationFilter !== 'all') {
      if (locationFilter === 'with_location') {
        filtered = filtered.filter(sig => sig.geolocation);
      } else if (locationFilter === 'without_location') {
        filtered = filtered.filter(sig => !sig.geolocation);
      } else if (locationFilter === 'valid_area') {
        filtered = filtered.filter(sig => sig.geolocation?.validation?.within_work_area);
      }
    }

    setFilteredSignatures(filtered);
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
    return new Date(timestamp).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getConfidenceColor = (score) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-blue-600';
    if (score >= 50) return 'text-amber-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center py-12 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Carregando assinaturas...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <AlertTriangle className="w-12 h-12 mx-auto text-red-500 mb-4" />
        <p className="text-red-600 mb-4">{error}</p>
        <button
          onClick={loadSignatures}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Tentar Novamente
        </button>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header e filtros */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Assinaturas Digitais
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({filteredSignatures.length} de {signatures.length})
            </span>
          </h2>
          
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center px-3 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50"
          >
            <Filter className="w-4 h-4 mr-2" />
            Filtros
            <ChevronDown className={`w-4 h-4 ml-1 transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Barra de busca */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Buscar por funcionário, matrícula ou tipo de documento..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Filtros expandidos */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              >
                <option value="all">Todos</option>
                <option value="verified">Verificadas</option>
                <option value="suspicious">Suspeitas</option>
                <option value="tampered">Comprometidas</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Período</label>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              >
                <option value="all">Todos</option>
                <option value="today">Hoje</option>
                <option value="week">Última semana</option>
                <option value="month">Último mês</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Localização</label>
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              >
                <option value="all">Todas</option>
                <option value="with_location">Com localização</option>
                <option value="without_location">Sem localização</option>
                <option value="valid_area">Área válida</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Lista de assinaturas */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {filteredSignatures.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Shield className="w-12 h-12 mx-auto mb-4" />
            <p>Nenhuma assinatura encontrada</p>
            <p className="text-sm mt-2">Tente ajustar os filtros ou termos de busca</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Funcionário
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Documento
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data/Hora
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Confiança
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Localização
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredSignatures.map((signature) => {
                  const StatusIcon = getStatusIcon(signature.status);
                  return (
                    <tr key={signature.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {signature.employee?.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            Mat: {signature.employee?.matricula}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{signature.document?.type}</div>
                        <div className="text-sm text-gray-500">{signature.document?.id}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-900">
                          <Clock className="w-4 h-4 mr-1 text-gray-400" />
                          {formatTimestamp(signature.timestamp)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(signature.status)}`}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {signature.status}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-medium ${getConfidenceColor(signature.confidenceScore)}`}>
                          {signature.confidenceScore}%
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {signature.geolocation ? (
                          <div className="flex items-center text-sm">
                            <MapPin className="w-4 h-4 mr-1 text-green-500" />
                            <span className={signature.geolocation.validation?.within_work_area ? 'text-green-600' : 'text-amber-600'}>
                              {signature.geolocation.validation?.within_work_area ? 'Válida' : 'Fora da área'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleViewSignature(signature.id)}
                          className="text-blue-600 hover:text-blue-900 mr-3"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button className="text-gray-600 hover:text-gray-900">
                          <Download className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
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

export default SignatureList;
