import React, { useState } from 'react';
import { toast } from 'sonner';

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { Shield, RefreshCw, CheckCircle, XCircle, AlertCircle, AlertTriangle, Clock, TrendingUp } from "lucide-react";

const CAValidationPanel = ({ 
  validationStats, 
  loading, 
  error, 
  lastValidation, 
  onValidateAll, 
  problematicEquipments = [],
  isStale = false 
}) => {
  const [validating, setValidating] = useState(false);

  const handleValidateAll = async () => {
    setValidating(true);
    try {
      await onValidateAll();
      toast.success('Validação concluída com sucesso!');
    } catch (error) {
      toast.error('Erro na validação: ' + error.message);
    } finally {
      setValidating(false);
    }
  };

  const getValidationProgress = () => {
    if (!validationStats || validationStats.total === 0) return 0;
    return Math.round((validationStats.valid / validationStats.total) * 100);
  };

  const getStatusColor = (count, total) => {
    if (total === 0) return 'text-gray-500';
    const percentage = (count / total) * 100;
    if (percentage === 0) return 'text-gray-500';
    if (percentage < 10) return 'text-green-600';
    if (percentage < 30) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading && !validationStats) {
    return (
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div className="flex items-center space-x-3">
            <Skeleton className="h-8 w-8 rounded" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-blue-50">
              <Shield className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <CardTitle className="text-lg font-semibold">
                Status de Validação dos C.A.s
              </CardTitle>
              <CardDescription className="text-sm text-muted-foreground">
                {validationStats?.total > 0 
                  ? `${validationStats.total} EPIs analisados`
                  : 'Nenhum EPI para validar'
                }
                {lastValidation && (
                  <span className="ml-2">
                    • Última validação: {new Date(lastValidation).toLocaleString('pt-BR')}
                  </span>
                )}
              </CardDescription>
            </div>
          </div>
          
          <Button
            onClick={handleValidateAll}
            disabled={validating || loading}
            variant={isStale ? "default" : "outline"}
            size="sm"
            className="flex items-center space-x-2"
          >
            <RefreshCw className={`h-4 w-4 ${validating ? 'animate-spin' : ''}`} />
            <span>{validating ? 'Validando...' : 'Validar Todos'}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isStale && !loading && (
          <Alert>
            <Clock className="h-4 w-4" />
            <AlertDescription>
              A validação está desatualizada. Clique em "Validar Todos" para atualizar.
            </AlertDescription>
          </Alert>
        )}

        {validationStats && validationStats.total > 0 && (
          <>
            {/* Progress bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">EPIs Válidos</span>
                <span className="text-muted-foreground">
                  {validationStats.valid}/{validationStats.total} ({getValidationProgress()}%)
                </span>
              </div>
              <Progress 
                value={getValidationProgress()} 
                className="h-2"
              />
            </div>

            {/* Status breakdown */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="flex items-center space-x-2 p-3 rounded-lg bg-green-50 border border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <div>
                  <p className="text-sm font-medium text-green-900">Válidos</p>
                  <p className="text-lg font-bold text-green-700">{validationStats.valid}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2 p-3 rounded-lg bg-red-50 border border-red-200">
                <XCircle className="h-4 w-4 text-red-600" />
                <div>
                  <p className="text-sm font-medium text-red-900">Vencidos</p>
                  <p className="text-lg font-bold text-red-700">{validationStats.expired}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2 p-3 rounded-lg bg-orange-50 border border-orange-200">
                <AlertCircle className="h-4 w-4 text-orange-600" />
                <div>
                  <p className="text-sm font-medium text-orange-900">Inativos</p>
                  <p className="text-lg font-bold text-orange-700">{validationStats.inactive}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2 p-3 rounded-lg bg-gray-50 border border-gray-200">
                <AlertTriangle className="h-4 w-4 text-gray-600" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Não encontrados</p>
                  <p className="text-lg font-bold text-gray-700">{validationStats.notFound}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2 p-3 rounded-lg bg-red-50 border border-red-200">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <div>
                  <p className="text-sm font-medium text-red-900">Erros</p>
                  <p className="text-lg font-bold text-red-700">{validationStats.error}</p>
                </div>
              </div>
            </div>

            {/* Problematic equipments alert */}
            {problematicEquipments.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">
                      {problematicEquipments.length} EPI(s) com problemas de validação:
                    </p>
                    <div className="space-y-1">
                      {problematicEquipments.slice(0, 3).map((equipment, index) => (
                        <div key={index} className="text-sm">
                          • C.A. {equipment.ca}: {equipment.validation.message}
                        </div>
                      ))}
                      {problematicEquipments.length > 3 && (
                        <div className="text-sm text-muted-foreground">
                          ... e mais {problematicEquipments.length - 3} EPI(s)
                        </div>
                      )}
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Success message */}
            {validationStats.valid === validationStats.total && validationStats.total > 0 && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  🎉 Parabéns! Todos os EPIs cadastrados possuem certificados válidos.
                </AlertDescription>
              </Alert>
            )}
          </>
        )}

        {validationStats && validationStats.total === 0 && (
          <div className="text-center py-8">
            <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 font-medium">Nenhum EPI cadastrado para validar</p>
            <p className="text-sm text-gray-500 mt-1">
              Cadastre EPIs para visualizar o status de validação dos certificados
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CAValidationPanel;
