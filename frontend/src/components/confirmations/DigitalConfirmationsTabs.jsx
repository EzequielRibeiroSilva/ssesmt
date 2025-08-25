import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, Search, List, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import ConfirmationsList from './ConfirmationsList';
import CodeSearch from './CodeSearch';

const DigitalConfirmationsTabs = ({ 
  confirmations, 
  stats, 
  loading, 
  onRefresh,
  onResend 
}) => {
  const [activeTab, setActiveTab] = useState('list');

  return (
    <div className="space-y-8">
      {/* Header - Design Minimalista */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <MessageCircle className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Confirmações Digitais
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {confirmations.length} {confirmations.length === 1 ? 'confirmação registrada' : 'confirmações registradas'}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Gerencie confirmações por WhatsApp de EPIs e treinamentos
            </p>
          </div>


        </div>

        {/* Cards de Estatísticas - Estilo Minimalista */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Total</p>
                  <p className="text-2xl font-bold text-foreground">{stats.total || 0}</p>
                </div>
                <div className="p-3 rounded-lg bg-primary/10 text-primary border-primary/20">
                  <MessageCircle className="h-6 w-6" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Confirmações registradas
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Pendentes</p>
                  <p className="text-2xl font-bold text-foreground">{stats.pending || 0}</p>
                </div>
                <div className="p-3 rounded-lg bg-yellow-50 text-yellow-700 border-yellow-200">
                  <Clock className="h-6 w-6" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Aguardando confirmação
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Confirmados</p>
                  <p className="text-2xl font-bold text-foreground">{stats.confirmed || 0}</p>
                </div>
                <div className="p-3 rounded-lg bg-green-50 text-green-700 border-green-200">
                  <CheckCircle className="h-6 w-6" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Confirmações realizadas
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Expirados</p>
                  <p className="text-2xl font-bold text-foreground">{stats.expired || 0}</p>
                </div>
                <div className="p-3 rounded-lg bg-destructive/10 text-destructive border-destructive/20">
                  <AlertTriangle className="h-6 w-6" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Confirmações expiradas
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tabs de Navegação - Estilo Minimalista */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="list">Lista de Confirmações</TabsTrigger>
          <TabsTrigger value="search">Buscar por Código</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="mt-6">
          <ConfirmationsList 
            confirmations={confirmations}
            loading={loading}
            onResend={onResend}
          />
        </TabsContent>

        <TabsContent value="search" className="mt-6">
          <CodeSearch />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DigitalConfirmationsTabs;
