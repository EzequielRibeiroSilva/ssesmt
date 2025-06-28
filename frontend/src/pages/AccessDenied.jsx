import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, Lock, ArrowLeft, Home } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

const AccessDenied = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleGoBack = () => {
    navigate(-1);
  };

  const handleGoHome = () => {
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full space-y-6">
        {/* Ícone de Acesso Negado */}
        <div className="text-center">
          <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
            <Lock className="h-8 w-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Acesso Negado</h1>
          <p className="text-muted-foreground mt-2">
            Você não tem permissão para acessar esta página
          </p>
        </div>

        {/* Card de Informações */}
        <Card className="border-destructive/20">
          <CardHeader className="text-center pb-4">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Shield className="h-5 w-5 text-destructive" />
              <CardTitle className="text-lg text-destructive">Área Administrativa</CardTitle>
            </div>
            <CardDescription>
              Esta página é restrita a administradores do sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="border-amber-200 bg-amber-50">
              <Shield className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">
                <strong>Seu nível de acesso:</strong> {user?.type === 'common' ? 'Usuário Comum' : user?.type || 'Não identificado'}
                <br />
                <strong>Acesso necessário:</strong> Administrador ou Master
              </AlertDescription>
            </Alert>

            <div className="text-sm text-muted-foreground space-y-2">
              <p>
                <strong>Dashboard de Notificações</strong> é uma ferramenta administrativa que permite:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Monitorar sistema de notificações</li>
                <li>Executar jobs manualmente</li>
                <li>Processar emails em lote</li>
                <li>Visualizar métricas técnicas</li>
              </ul>
            </div>

            <div className="flex flex-col gap-3 pt-4">
              <Button onClick={handleGoHome} className="w-full">
                <Home className="mr-2 h-4 w-4" />
                Ir para Dashboard Principal
              </Button>
              <Button onClick={handleGoBack} variant="outline" className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar à Página Anterior
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Informações de Contato */}
        <div className="text-center text-sm text-muted-foreground">
          <p>
            Precisa de acesso administrativo?
            <br />
            Entre em contato com o administrador do sistema.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AccessDenied;
