import React, { useState } from 'react';
import {
  Shield,
  BarChart3,
  List,
  Settings,
  HelpCircle,
  TrendingUp,
  MapPin,
  Clock
} from 'lucide-react';

// ShadCN UI Components
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { useUnit } from '../context/UnitContext';
import SignatureDashboard from '../components/SignatureDashboard';
import SignatureList from '../components/SignatureList';

const AdvancedSignatures = () => {
  const { selectedUnit, isMultiUnit } = useUnit();
  const [activeTab, setActiveTab] = useState('dashboard');

  const tabs = [
    {
      id: 'dashboard',
      label: 'Painel',
      icon: BarChart3,
      description: 'Visão geral e estatísticas'
    },
    {
      id: 'signatures',
      label: 'Assinaturas',
      icon: List,
      description: 'Lista e filtros de assinaturas'
    },
    {
      id: 'settings',
      label: 'Configurações',
      icon: Settings,
      description: 'Configurações do sistema'
    }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <SignatureDashboard />;
      case 'signatures':
        return <SignatureList />;
      case 'settings':
        return <SettingsTab />;
      default:
        return <SignatureDashboard />;
    }
  };

  const SettingsTab = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Configurações de Assinaturas Avançadas</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configurações de Geolocalização */}
        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center mb-4">
            <MapPin className="w-5 h-5 text-blue-600 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Geolocalização</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-gray-300 text-blue-600" defaultChecked />
                <span className="ml-2 text-sm text-gray-700">Solicitar localização automaticamente</span>
              </label>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Raio permitido para área de trabalho (metros)
              </label>
              <input
                type="number"
                defaultValue="500"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            
            <div>
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-gray-300 text-blue-600" defaultChecked />
                <span className="ml-2 text-sm text-gray-700">Validar área de trabalho</span>
              </label>
            </div>
            
            <div>
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-gray-300 text-blue-600" />
                <span className="ml-2 text-sm text-gray-700">Permitir assinatura sem localização</span>
              </label>
            </div>
          </div>
        </div>

        {/* Configurações de Timestamp */}
        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center mb-4">
            <Clock className="w-5 h-5 text-green-600 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Carimbo de Tempo</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Servidor NTP primário
              </label>
              <input
                type="text"
                defaultValue="pool.ntp.org"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Servidor NTP secundário
              </label>
              <input
                type="text"
                defaultValue="time.google.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            
            <div>
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-gray-300 text-green-600" defaultChecked />
                <span className="ml-2 text-sm text-gray-700">Usar fallback para hora do sistema</span>
              </label>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Precisão mínima (ms)
              </label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                <option value="1">1ms (Máxima)</option>
                <option value="10">10ms (Alta)</option>
                <option value="100" selected>100ms (Padrão)</option>
                <option value="1000">1s (Básica)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Configurações de Segurança */}
        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center mb-4">
            <Shield className="w-5 h-5 text-purple-600 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Segurança</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Algoritmo de hash
              </label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                <option value="sha256" selected>SHA-256</option>
                <option value="sha512">SHA-512</option>
                <option value="blake2b">BLAKE2b</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Score mínimo de confiança
              </label>
              <input
                type="range"
                min="0"
                max="100"
                defaultValue="70"
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>0%</span>
                <span>70%</span>
                <span>100%</span>
              </div>
            </div>
            
            <div>
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-gray-300 text-purple-600" defaultChecked />
                <span className="ml-2 text-sm text-gray-700">Verificação automática de integridade</span>
              </label>
            </div>
            
            <div>
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-gray-300 text-purple-600" />
                <span className="ml-2 text-sm text-gray-700">Alertar sobre assinaturas suspeitas</span>
              </label>
            </div>
          </div>
        </div>

        {/* Configurações de Relatórios */}
        <div className="bg-white p-6 rounded-lg shadow border">
          <div className="flex items-center mb-4">
            <TrendingUp className="w-5 h-5 text-amber-600 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Relatórios</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-gray-300 text-amber-600" defaultChecked />
                <span className="ml-2 text-sm text-gray-700">Relatórios automáticos semanais</span>
              </label>
            </div>
            
            <div>
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-gray-300 text-amber-600" />
                <span className="ml-2 text-sm text-gray-700">Alertas por email</span>
              </label>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Retenção de dados (dias)
              </label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                <option value="30">30 dias</option>
                <option value="90">90 dias</option>
                <option value="365" selected>1 ano</option>
                <option value="1825">5 anos</option>
                <option value="-1">Permanente</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Formato de exportação padrão
              </label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                <option value="pdf" selected>PDF</option>
                <option value="excel">Excel</option>
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Botões de ação */}
      <div className="flex justify-end space-x-4">
        <button className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50">
          Cancelar
        </button>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700">
          Salvar Configurações
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header da página */}
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <Shield className="w-8 h-8 text-blue-600 mr-3" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Assinaturas Digitais Avançadas</h1>
              <div className="flex items-center space-x-2">
                <p className="text-gray-600">
                  Sistema de assinaturas com timestamp, geolocalização e verificação de integridade
                </p>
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
          </div>

          {/* Indicadores de status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                <span className="text-sm font-medium text-green-800">Sistema Operacional</span>
              </div>
              <p className="text-xs text-green-600 mt-1">Todos os serviços funcionando</p>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                <span className="text-sm font-medium text-blue-800">NTP Sincronizado</span>
              </div>
              <p className="text-xs text-blue-600 mt-1">Carimbo de tempo preciso disponível</p>
            </div>
            
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                <span className="text-sm font-medium text-purple-800">Geolocalização Ativa</span>
              </div>
              <p className="text-xs text-purple-600 mt-1">Captura de localização habilitada</p>
            </div>
          </div>
        </div>

        {/* Navegação por abas com ShadCN */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            {tabs.map(({ id, label, icon: Icon }) => (
              <TabsTrigger key={id} value={id} className="flex items-center space-x-2">
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="dashboard">
            <Card>
              <CardContent className="p-6">
                <SignatureDashboard />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="signatures">
            <Card>
              <CardContent className="p-6">
                <SignatureList />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardContent className="p-6">
                <SettingsTab />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Ajuda */}
        <div className="mt-8  border border-[#F0FDF4] rounded-lg p-4 bg-[#F0FDF4]">
          <div className="flex items-start">
            <HelpCircle className="w-5 h-5 text-[#34A34A] mr-3 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-[#34A34A]">Precisa de ajuda?</h3>
              <p className="text-sm text-[#34A34A] mt-1">
                As assinaturas avançadas oferecem maior segurança jurídica através de carimbo de tempo preciso,
                geolocalização e verificação de integridade. Para mais informações, consulte a documentação.
              </p>
              <button className="text-sm text-[#34A34A] hover:text-[#1D6534] mt-2 underline">
                Ver documentação completa
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedSignatures;
