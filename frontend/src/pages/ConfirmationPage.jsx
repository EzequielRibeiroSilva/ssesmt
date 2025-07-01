import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, AlertTriangle, Clock, Shield, Mail, User, Building } from "lucide-react";
import api from '@/services/api';

const ConfirmationPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [matricula, setMatricula] = useState('');
  const [matriculaError, setMatriculaError] = useState('');
  const [geolocation, setGeolocation] = useState(null);
  const [geolocationError, setGeolocationError] = useState(null);
  const [requestingLocation, setRequestingLocation] = useState(false);

  // Validar token ao carregar a página
  useEffect(() => {
    if (token) {
      validateToken();
    } else {
      setError('Token de confirmação não fornecido');
      setLoading(false);
    }
  }, [token]);

  /**
   * Capturar geolocalização do usuário
   */
  const requestGeolocation = () => {
    setRequestingLocation(true);
    setGeolocationError(null);

    if (!navigator.geolocation) {
      setGeolocationError('Geolocalização não é suportada neste navegador');
      setRequestingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const locationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date().toISOString()
        };
        setGeolocation(locationData);
        setRequestingLocation(false);
        console.log('📍 Geolocalização capturada:', locationData);
      },
      (error) => {
        let errorMessage = 'Erro ao obter localização';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Permissão de localização negada. Por favor, permita o acesso à localização.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Localização indisponível. Verifique se o GPS está ativado.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Tempo limite para obter localização. Tente novamente.';
            break;
        }
        setGeolocationError(errorMessage);
        setRequestingLocation(false);
        console.error('❌ Erro de geolocalização:', error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutos
      }
    );
  };

  /**
   * Validar token de confirmação
   */
  const validateToken = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/confirmations/validate/${token}`);
      
      if (response.data.success) {
        setConfirmation(response.data.data);
      } else {
        // Tratar diferentes tipos de erro
        if (response.data.meta?.alreadyConfirmed) {
          setError({
            type: 'already_confirmed',
            message: 'Esta confirmação já foi processada',
            confirmedAt: response.data.meta.confirmedAt
          });
        } else if (response.data.meta?.expired) {
          setError({
            type: 'expired',
            message: 'Este link de confirmação expirou',
            expiresAt: response.data.meta.expiresAt
          });
        } else if (response.data.meta?.blocked) {
          setError({
            type: 'blocked',
            message: 'Este link foi bloqueado por muitas tentativas'
          });
        } else {
          setError({
            type: 'invalid',
            message: response.data.error || 'Token inválido'
          });
        }
      }
    } catch (error) {
      console.error('Erro ao validar token:', error);
      setError({
        type: 'network',
        message: 'Erro de conexão. Tente novamente.'
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Validar matrícula
   */
  const validateMatricula = (matricula) => {
    const cleaned = matricula.trim();

    if (!cleaned) {
      return 'Matrícula é obrigatória';
    }

    if (cleaned.length < 2) {
      return 'Matrícula deve ter pelo menos 2 caracteres';
    }

    return null;
  };

  /**
   * Processar confirmação
   */
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validar matrícula
    const matriculaValidation = validateMatricula(matricula);
    if (matriculaValidation) {
      setMatriculaError(matriculaValidation);
      return;
    }

    // VALIDAÇÃO CRÍTICA: Geolocalização obrigatória para compliance legal
    if (!geolocation) {
      setError({
        type: 'geolocation_required',
        message: 'A localização é obrigatória para confirmar a participação. Clique em "Permitir Localização" acima.'
      });
      return;
    }

    setMatriculaError('');
    setSubmitting(true);

    try {
      const response = await api.post(`/confirmations/confirm/${token}`, {
        cpf: matricula.trim().toUpperCase(), // Enviar matrícula limpa
        geolocation: geolocation // Incluir dados de geolocalização
      });

      if (response.data.success) {
        setSuccess(true);
        setConfirmation(response.data.confirmation);
      } else {
        if (response.data.invalidMatricula) {
          setMatriculaError('Matrícula não confere com o funcionário');
        } else {
          setError({
            type: 'validation',
            message: response.data.error || 'Erro ao processar confirmação'
          });
        }
      }
    } catch (error) {
      console.error('Erro ao processar confirmação:', error);
      setError({
        type: 'network',
        message: 'Erro de conexão. Tente novamente.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Renderizar loading
   */
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Skeleton className="h-8 w-3/4 mx-auto mb-2" />
            <Skeleton className="h-4 w-full" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  /**
   * Renderizar sucesso
   */
  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle className="text-green-800">Confirmação Realizada!</CardTitle>
            <CardDescription>
              Sua confirmação foi processada com sucesso
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {confirmation && (
              <div className="bg-green-50 p-4 rounded-lg space-y-2">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-green-600" />
                  <span className="font-medium">{confirmation.employee.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-green-600" />
                  <span className="text-sm">
                    {confirmation.type === 'EPI' ? 'Entrega de EPI' :
                     confirmation.type === 'FICHA' ? 'Criação de Ficha de EPI' :
                     'Participação em Treinamento'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-green-600" />
                  <span className="text-sm">
                    Confirmado em {new Date(confirmation.confirmedAt).toLocaleString('pt-BR')}
                  </span>
                </div>

                {confirmation.verificationCode && (
                  <div className="bg-white border border-green-300 rounded-md p-3 mt-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-green-800">Código de Verificação:</p>
                        <p className="text-lg font-mono text-green-900 mt-1 select-all">{confirmation.verificationCode}</p>
                      </div>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(confirmation.verificationCode);
                          // Feedback visual simples
                          const btn = event.target;
                          const originalText = btn.textContent;
                          btn.textContent = '✓';
                          setTimeout(() => btn.textContent = originalText, 1000);
                        }}
                        className="text-green-600 hover:text-green-800 p-2 rounded hover:bg-green-100 transition-colors"
                        title="Copiar código"
                      >
                        📋
                      </button>
                    </div>
                    <p className="text-xs text-green-600 mt-2">
                      Use este código para rastrear esta confirmação no sistema
                    </p>
                  </div>
                )}
              </div>
            )}
            
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Esta confirmação foi registrada em nosso sistema e possui validade legal.
                Guarde este comprovante para seus registros.
              </AlertDescription>
            </Alert>
            
            <Button 
              onClick={() => window.close()} 
              className="w-full"
              variant="outline"
            >
              Fechar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  /**
   * Renderizar erro
   */
  if (error) {
    const getErrorIcon = () => {
      switch (error.type) {
        case 'already_confirmed':
          return <CheckCircle className="w-8 h-8 text-blue-600" />;
        case 'expired':
          return <Clock className="w-8 h-8 text-orange-600" />;
        case 'blocked':
        case 'invalid':
          return <AlertTriangle className="w-8 h-8 text-red-600" />;
        default:
          return <AlertTriangle className="w-8 h-8 text-gray-600" />;
      }
    };

    const getErrorColor = () => {
      switch (error.type) {
        case 'already_confirmed':
          return 'blue';
        case 'expired':
          return 'orange';
        case 'blocked':
        case 'invalid':
          return 'red';
        default:
          return 'gray';
      }
    };

    const color = getErrorColor();

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className={`mx-auto w-16 h-16 bg-${color}-100 rounded-full flex items-center justify-center mb-4`}>
              {getErrorIcon()}
            </div>
            <CardTitle className={`text-${color}-800`}>
              {error.type === 'already_confirmed' ? 'Já Confirmado' : 'Erro na Confirmação'}
            </CardTitle>
            <CardDescription>
              {error.message}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error.type === 'already_confirmed' && error.confirmedAt && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Confirmado em {new Date(error.confirmedAt).toLocaleString('pt-BR')}
                </AlertDescription>
              </Alert>
            )}
            
            {error.type === 'expired' && error.expiresAt && (
              <Alert variant="destructive">
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  Este link expirou em {new Date(error.expiresAt).toLocaleString('pt-BR')}.
                  Entre em contato com o setor de Segurança do Trabalho para obter um novo link.
                </AlertDescription>
              </Alert>
            )}
            
            {error.type === 'network' && (
              <Button onClick={validateToken} className="w-full" variant="outline">
                Tentar Novamente
              </Button>
            )}
            
            <Button 
              onClick={() => window.close()} 
              className="w-full"
              variant="outline"
            >
              Fechar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  /**
   * Renderizar formulário de confirmação
   */
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <CardTitle className="text-blue-800">Confirmação Digital</CardTitle>
          <CardDescription>
            {confirmation?.type === 'EPI' ? 'Confirme o recebimento do EPI' :
             confirmation?.type === 'FICHA' ? 'Confirme a ciência da criação da sua Ficha de EPI' :
             'Confirme sua participação no treinamento'}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {confirmation && (
            <div className="bg-blue-50 p-4 rounded-lg space-y-2">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <span className="font-medium">{confirmation.employee.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Matrícula: {confirmation.employee.matricula}</span>
              </div>
              {confirmation.metadata && (
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-blue-600" />
                  <span className="text-sm">
                    {confirmation.type === 'EPI'
                      ? confirmation.metadata.equipmentDescription
                      : confirmation.type === 'FICHA'
                      ? 'Ficha de Equipamentos de Proteção Individual'
                      : confirmation.metadata.trainingName}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Seção de Geolocalização Obrigatória */}
          <div className="space-y-4 p-4 border border-orange-200 rounded-lg bg-orange-50">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-orange-600" />
              <h3 className="font-semibold text-orange-800">Localização Obrigatória</h3>
            </div>

            <p className="text-sm text-orange-700">
              Para garantir a autenticidade da confirmação e atender aos requisitos legais,
              é necessário permitir o acesso à sua localização.
            </p>

            {!geolocation && !geolocationError && (
              <Button
                type="button"
                onClick={requestGeolocation}
                disabled={requestingLocation}
                className="w-full bg-orange-600 hover:bg-orange-700"
              >
                {requestingLocation ? 'Obtendo localização...' : 'Permitir Localização'}
              </Button>
            )}

            {geolocationError && (
              <Alert className="border-red-200 bg-red-50">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">
                  {geolocationError}
                  <Button
                    type="button"
                    onClick={requestGeolocation}
                    disabled={requestingLocation}
                    className="ml-2 text-xs bg-red-600 hover:bg-red-700"
                    size="sm"
                  >
                    Tentar Novamente
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {geolocation && (
              <Alert className="border-green-200 bg-green-50">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-700">
                  ✅ Localização capturada com sucesso
                  <div className="text-xs mt-1 font-mono">
                    Lat: {geolocation.latitude.toFixed(6)}, Lng: {geolocation.longitude.toFixed(6)}
                    <br />
                    Precisão: ±{geolocation.accuracy}m
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="matricula">Matrícula do Funcionário</Label>
              <Input
                id="matricula"
                type="text"
                placeholder="Digite sua matrícula"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value.toUpperCase())}
                required
                className={matriculaError ? 'border-red-500' : ''}
              />
              {matriculaError && (
                <p className="text-sm text-red-600">{matriculaError}</p>
              )}
            </div>

            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                Digite sua matrícula para confirmar sua identidade e validar a operação.
              </AlertDescription>
            </Alert>

            <Button
              type="submit"
              className="w-full"
              disabled={submitting || !matricula || !geolocation}
            >
              {submitting ? 'Processando...' :
               !geolocation ? 'Aguardando localização...' : 'Confirmar'}
            </Button>
          </form>
          
          {confirmation && (
            <div className="text-center text-sm text-gray-500">
              <p>Este link expira em {new Date(confirmation.expiresAt).toLocaleString('pt-BR')}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ConfirmationPage;
