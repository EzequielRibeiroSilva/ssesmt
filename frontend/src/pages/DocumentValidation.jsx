import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Shield,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  FileText,
  User,
  Building,
  Calendar,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';

const DocumentValidation = () => {
  const { codigo } = useParams();
  const [loading, setLoading] = useState(true);
  const [validationResult, setValidationResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (codigo) {
      validateDocument();
    }
  }, [codigo]);

  const validateDocument = async () => {
    try {
      setLoading(true);
      setError(null);

      // Usar URL completa para evitar problemas de CORS
      const API_BASE_URL = 'http://localhost:5002'; // URL base sem /api
      const response = await fetch(`${API_BASE_URL}/api/public/validate/${codigo}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setValidationResult(data.data);
        toast.success('Documento validado com sucesso!');
      } else {
        setError(data.message || 'Documento não encontrado');
        toast.error(data.message || 'Documento não encontrado');
      }
    } catch (err) {
      console.error('Erro na validação:', err);
      setError('Erro ao validar documento. Tente novamente.');
      toast.error('Erro ao validar documento');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = () => {
    if (loading) return <Loader2 className="h-8 w-8 animate-spin text-blue-600" />;
    if (validationResult?.valid) return <CheckCircle className="h-8 w-8 text-green-600" />;
    return <XCircle className="h-8 w-8 text-red-600" />;
  };

  const getStatusColor = () => {
    if (loading) return 'blue';
    if (validationResult?.valid) return 'green';
    return 'red';
  };

  const getStatusText = () => {
    if (loading) return 'Validando...';
    if (validationResult?.valid) return 'DOCUMENTO VÁLIDO';
    return 'DOCUMENTO INVÁLIDO';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('pt-BR');
  };

  const getDocumentAge = (ageInDays) => {
    if (ageInDays === 0) return 'Hoje';
    if (ageInDays === 1) return '1 dia atrás';
    if (ageInDays < 30) return `${ageInDays} dias atrás`;
    if (ageInDays < 365) return `${Math.floor(ageInDays / 30)} meses atrás`;
    return `${Math.floor(ageInDays / 365)} anos atrás`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2 px-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Validação de Documento</h1>
          <p className="text-sm sm:text-base text-gray-600">Sistema SSESMT - Verificação de Autenticidade</p>
        </div>

        {/* Status Card */}
        <Card className="border-0 shadow-lg mx-2 sm:mx-0">
          <CardHeader className="text-center pb-4 px-4 sm:px-6">
            <div className={`mx-auto w-12 h-12 sm:w-16 sm:h-16 bg-${getStatusColor()}-100 rounded-full flex items-center justify-center mb-4`}>
              {getStatusIcon()}
            </div>
            <CardTitle className={`text-${getStatusColor()}-800 text-lg sm:text-xl`}>
              {getStatusText()}
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm break-all px-2">
              Código: {codigo?.substring(0, 8)}...
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 px-4 sm:px-6">
            {loading && (
              <div className="text-center py-8">
                <p className="text-gray-600">Verificando autenticidade do documento...</p>
              </div>
            )}

            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {validationResult && (
              <>
                {validationResult.valid ? (
                  <Alert className="border-green-200 bg-green-50">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      ✅ Este documento é autêntico e foi verificado com sucesso.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>
                      ❌ Este documento não pôde ser verificado ou não é autêntico.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Document Details */}
                {validationResult.document && (
                  <div className="space-y-6">
                    {/* Document Info */}
                    <div className="space-y-3">
                      <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Informações do Documento
                      </h3>

                      <div className="space-y-3 text-sm">
                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                          <span className="text-gray-600 font-medium">Tipo:</span>
                          <Badge variant="outline" className="self-start sm:self-center">{validationResult.document.type}</Badge>
                        </div>

                        {/* Nome do arquivo com quebra responsiva */}
                        <div className="space-y-1">
                          <span className="text-gray-600 font-medium">Arquivo:</span>
                          <div className="bg-gray-50 p-2 rounded border">
                            <span className="font-mono text-xs break-all text-gray-800">
                              {validationResult.document.fileName}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                          <span className="text-gray-600 font-medium">Criado em:</span>
                          <span className="font-medium text-gray-800">{formatDate(validationResult.document.createdAt)}</span>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                          <span className="text-gray-600 font-medium">Idade:</span>
                          <span className="font-medium text-gray-800">{getDocumentAge(validationResult.document.ageInDays)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Employee & Company Info */}
                    <div className="space-y-3">
                      <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Informações do Colaborador
                      </h3>

                      <div className="space-y-3 text-sm">
                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                          <span className="text-gray-600 font-medium">Nome:</span>
                          <span className="font-medium text-gray-800">{validationResult.document.employee.name}</span>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                          <span className="text-gray-600 font-medium">Matrícula:</span>
                          <span className="font-medium text-gray-800">{validationResult.document.employee.matricula}</span>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                          <span className="text-gray-600 font-medium">Empresa:</span>
                          <span className="font-medium text-gray-800">{validationResult.document.company.name}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Verification Details */}
                {validationResult.verification && (
                  <div className="border-t pt-4">
                    <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-3">
                      <Shield className="h-4 w-4" />
                      Detalhes da Verificação
                    </h3>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Status:</span>
                        <Badge variant={validationResult.valid ? "default" : "destructive"}>
                          {validationResult.verification.status}
                        </Badge>
                      </div>
                      
                      <div className="flex justify-between">
                        <span className="text-gray-600">Verificado em:</span>
                        <span className="font-medium">{formatDate(validationResult.verification.verifiedAt)}</span>
                      </div>
                      
                      <div className="mt-3">
                        <p className="text-gray-700 text-sm">
                          {validationResult.verification.message}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Actions */}
            <div className="flex justify-center pt-4 border-t">
              <Button
                onClick={validateDocument}
                disabled={loading}
                className="px-8"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Validando...
                  </>
                ) : (
                  'Validar Novamente'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-xs sm:text-sm text-gray-500 px-4">
          <p>Sistema SSESMT - Segurança e Saúde no Trabalho</p>
          <p className="break-words">Validação realizada em {new Date().toLocaleString('pt-BR')}</p>
        </div>
      </div>
    </div>
  );
};

export default DocumentValidation;
