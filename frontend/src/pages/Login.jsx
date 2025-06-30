import { useState, useRef } from 'react';
import { useNavigate } from "react-router-dom";
import { login } from '../services/auth.service';
import { useAuth } from '../context/AuthContext';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Shield, Mail, Lock } from "lucide-react";

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login: setAuthUser } = useAuth();

  // Ref para controlar debounce
  const debounceRef = useRef(null);
  const lastSubmitTime = useRef(0);

  const handleLogin = async (event) => {
    event.preventDefault();

    // Implementar debounce para evitar múltiplas submissões
    const now = Date.now();
    const timeSinceLastSubmit = now - lastSubmitTime.current;

    // Evitar submissões muito rápidas (menos de 1 segundo)
    if (timeSinceLastSubmit < 1000) {
      console.warn('Submissão muito rápida, ignorando...');
      return;
    }

    // Cancelar tentativa anterior se existir
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Se já está carregando, ignorar nova submissão
    if (isLoading) {
      console.warn('Login já em andamento, ignorando nova submissão');
      return;
    }

    lastSubmitTime.current = now;
    setIsLoading(true);
    setError('');

    try {
      const response = await login(email, password);
      const { user } = response;

      // Update auth context
      setAuthUser(user);

      // Navigate based on user type
      if (user.type === "master") {
        navigate("/master-dashboard");
      } else if (user.type === "auxiliar") {
        navigate("/employees"); // Auxiliares vão direto para funcionários
      } else if (user.type === "common") {
        navigate("/employees");
      } else {
        navigate("/dashboard"); // Fallback para outros tipos
      }
    } catch (error) {
      // Verificar se é erro de rate limiting
      if (error.message && error.message.includes('429')) {
        setError("Muitas tentativas de login. Aguarde alguns minutos antes de tentar novamente.");
      } else {
        setError("Erro ao realizar login: " + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br   p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Logo e Título */}
        <div className="text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="flex items-center justify-center w-16 h-16 bg-primary rounded-full">
              <Shield className="w-8 h-8 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-primary mb-2">SSESMT</h1>
          <p className="text-muted-foreground">Sistema de Segurança e Saúde no Trabalho</p>
        </div>

        {/* Card de Login */}
        <Card className="w-full">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Bem-vindo</CardTitle>
            <CardDescription className="text-center">
              Faça login para acessar o sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  
                  <Input
                    id="email"
                    type="email"
                    placeholder="Digite seu email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-12"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <div className="relative">
                  
                  <Input
                    id="password"
                    type="password"
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-12"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLoading ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>

            <div className="text-center">
              <a
                href="https://w.app/f4Tct1"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Esqueci minha senha
              </a>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center space-y-1">
          <p className="text-xs text-muted-foreground">SSESMT® - 2024</p>
          <p className="text-xs text-muted-foreground">contato@ssesmt.com.br</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
