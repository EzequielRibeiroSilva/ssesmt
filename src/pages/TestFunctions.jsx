import React, { useState, useEffect } from 'react';
import { Shield, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import api from '@/services/api';

const TestFunctions = () => {
  const [functions, setFunctions] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadFunctions = async () => {
    try {
      setLoading(true);
      console.log('🔍 Carregando funções...');
      
      const response = await api.get('/functions');
      console.log('🔍 Resposta completa:', response);
      console.log('🔍 Dados:', response.data);
      console.log('🔍 Array de funções:', response.data.data);
      
      if (response.data.data) {
        response.data.data.forEach(func => {
          console.log(`🔍 ${func.name}: equipmentCount=${func.equipmentCount}, mandatoryCount=${func.mandatoryCount}`);
        });
      }
      
      setFunctions(response.data.data || []);
    } catch (error) {
      console.error('❌ Erro:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFunctions();
  }, []);

  const getRiskBadgeVariant = (riskLevel) => {
    switch (riskLevel) {
      case 'baixo': return 'default';
      case 'médio': return 'secondary';
      case 'alto': return 'destructive';
      default: return 'outline';
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Teste de Funções</h1>
        <p className="text-muted-foreground">
          Página de teste para verificar se os EPIs estão sendo exibidos corretamente
        </p>
        <Button onClick={loadFunctions} disabled={loading} className="mt-4">
          {loading ? 'Carregando...' : 'Recarregar Funções'}
        </Button>
      </div>

      <div className="mb-4">
        <p><strong>Total de funções carregadas:</strong> {functions.length}</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando funções...</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {functions.map((func) => (
            <Card key={func.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{func.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {func.description || 'Sem descrição'}
                    </CardDescription>
                  </div>
                  <Badge variant={getRiskBadgeVariant(func.riskLevel)}>
                    {func.riskLevel}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                  <div className="flex items-center">
                    <Users className="mr-1 h-4 w-4" />
                    {func.employeeCount || 0} colaborador(es)
                  </div>
                  <div className="flex items-center">
                    <Shield className="mr-1 h-4 w-4" />
                    <span style={{ color: 'red', fontWeight: 'bold' }}>
                      {func.equipmentCount || 0} EPI(s)
                    </span>
                  </div>
                </div>

                {func.mandatoryCount > 0 && (
                  <div className="text-xs text-muted-foreground mb-4">
                    {func.mandatoryCount} obrigatório(s)
                  </div>
                )}

                <div className="text-xs bg-gray-100 p-2 rounded">
                  <strong>Debug:</strong> equipmentCount = {JSON.stringify(func.equipmentCount)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default TestFunctions;
