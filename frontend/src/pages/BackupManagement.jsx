import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Shield, 
  Download, 
  Upload, 
  Play, 
  Square, 
  RefreshCw, 
  AlertTriangle,
  CheckCircle,
  Clock,
  HardDrive,
  Activity
} from 'lucide-react';
import { toast } from 'sonner';
import backupService from '../services/backup.service';

const BackupManagement = () => {
  const [health, setHealth] = useState(null);
  const [status, setStatus] = useState(null);
  const [backups, setBackups] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  // Carregar dados iniciais
  useEffect(() => {
    loadAllData();
    
    // Atualizar dados a cada 30 segundos
    const interval = setInterval(loadAllData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadAllData = async () => {
    try {
      const [healthData, statusData, backupsData, logsData] = await Promise.all([
        backupService.getBackupHealth(),
        backupService.getBackupStatus(),
        backupService.listBackups(),
        backupService.getBackupLogs(50)
      ]);

      setHealth(healthData.data);
      setStatus(statusData.data);
      setBackups(backupsData.data);
      setLogs(logsData.data.logs);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do sistema de backup');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    try {
      setCreating(true);
      await backupService.createBackup('manual-interface');
      toast.success('Backup criado com sucesso!');
      await loadAllData();
    } catch (error) {
      console.error('Erro ao criar backup:', error);
      toast.error('Erro ao criar backup');
    } finally {
      setCreating(false);
    }
  };

  const handleStartService = async () => {
    try {
      await backupService.startBackupService();
      toast.success('Serviço de backup iniciado');
      await loadAllData();
    } catch (error) {
      console.error('Erro ao iniciar serviço:', error);
      toast.error('Erro ao iniciar serviço de backup');
    }
  };

  const handleStopService = async () => {
    try {
      await backupService.stopBackupService();
      toast.success('Serviço de backup parado');
      await loadAllData();
    } catch (error) {
      console.error('Erro ao parar serviço:', error);
      toast.error('Erro ao parar serviço de backup');
    }
  };

  const handleVerifyBackup = async (backupId) => {
    try {
      const result = await backupService.verifyBackup(backupId);
      if (result.data.isValid) {
        toast.success('Backup verificado - íntegro');
      } else {
        toast.error(`Backup corrompido: ${result.data.issues.join(', ')}`);
      }
    } catch (error) {
      console.error('Erro ao verificar backup:', error);
      toast.error('Erro ao verificar backup');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Carregando sistema de backup...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Sistema de Backup e Recuperação
          </h1>
          <p className="text-muted-foreground">
            Gerenciamento completo de backups e recuperação de dados
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadAllData} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          <Button onClick={handleCreateBackup} disabled={creating}>
            <Download className="h-4 w-4 mr-2" />
            {creating ? 'Criando...' : 'Criar Backup'}
          </Button>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Saúde do Sistema */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Saúde do Sistema</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <span className="text-2xl">
                {health ? backupService.getHealthStatusIcon(health.status) : '❓'}
              </span>
              <div>
                <div className={`font-bold ${health ? backupService.getHealthStatusColor(health.status) : 'text-gray-600'}`}>
                  {health ? backupService.getHealthStatusText(health.status) : 'Carregando...'}
                </div>
                <div className="text-sm text-muted-foreground">
                  {health ? `${health.healthScore}/100` : '-'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Serviço Automático */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Serviço Automático</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className={`font-bold ${status?.isRunning ? 'text-green-600' : 'text-red-600'}`}>
                  {status?.isRunning ? 'Ativo' : 'Inativo'}
                </div>
                <div className="text-sm text-muted-foreground">
                  {status?.schedule || 'N/A'}
                </div>
              </div>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleStartService}
                  disabled={status?.isRunning}
                >
                  <Play className="h-3 w-3" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleStopService}
                  disabled={!status?.isRunning}
                >
                  <Square className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total de Backups */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total de Backups</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <HardDrive className="h-5 w-5 text-blue-600" />
              <div>
                <div className="font-bold text-2xl">{health?.totalBackups || 0}</div>
                <div className="text-sm text-muted-foreground">Disponíveis</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Último Backup */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Último Backup</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-green-600" />
              <div>
                <div className="font-bold">
                  {health?.lastBackup ? backupService.formatAge(health.lastBackup.timestamp) : 'Nunca'}
                </div>
                <div className="text-sm text-muted-foreground">
                  {health?.lastBackup?.success ? 'Sucesso' : 'Erro'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alertas */}
      {health?.issues && health.issues.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Problemas detectados:</strong>
            <ul className="mt-2 list-disc list-inside">
              {health.issues.map((issue, index) => (
                <li key={index}>{issue}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Tabs */}
      <Tabs defaultValue="backups" className="space-y-4">
        <TabsList>
          <TabsTrigger value="backups">Backups</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
          <TabsTrigger value="recovery">Recuperação</TabsTrigger>
        </TabsList>

        {/* Lista de Backups */}
        <TabsContent value="backups">
          <Card>
            <CardHeader>
              <CardTitle>Backups Disponíveis</CardTitle>
              <CardDescription>
                Lista de todos os backups criados no sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              {backups.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <HardDrive className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum backup encontrado</p>
                  <p className="text-sm">Clique em "Criar Backup" para começar</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {backups.map((backup) => (
                    <div key={backup.backupId} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium">{backup.backupId}</h3>
                          <Badge variant="outline">{backup.reason || 'manual'}</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          <span>{new Date(backup.timestamp).toLocaleString('pt-BR')}</span>
                          <span className="mx-2">•</span>
                          <span>{backup.size}</span>
                          <span className="mx-2">•</span>
                          <span>{backupService.formatAge(backup.timestamp)}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleVerifyBackup(backup.backupId)}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Verificar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            // TODO: Implementar modal de recuperação
                            toast.info('Funcionalidade de recuperação em desenvolvimento');
                          }}
                        >
                          <Upload className="h-4 w-4 mr-1" />
                          Recuperar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Logs */}
        <TabsContent value="logs">
          <Card>
            <CardHeader>
              <CardTitle>Logs do Sistema</CardTitle>
              <CardDescription>
                Últimas 50 entradas do log de backup
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {logs.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">Nenhum log encontrado</p>
                ) : (
                  logs.map((log, index) => (
                    <div key={index} className="text-sm font-mono p-2 bg-muted rounded">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recuperação */}
        <TabsContent value="recovery">
          <Card>
            <CardHeader>
              <CardTitle>Recuperação de Dados</CardTitle>
              <CardDescription>
                Ferramentas para recuperação completa ou seletiva do sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground mb-4">
                  Funcionalidade de recuperação em desenvolvimento
                </p>
                <p className="text-sm text-muted-foreground">
                  Use o script de linha de comando para recuperação: <code>npm run backup recover &lt;backup-id&gt;</code>
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default BackupManagement;
