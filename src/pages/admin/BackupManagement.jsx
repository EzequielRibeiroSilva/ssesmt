import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Loader2, Database, Download, AlertTriangle, CheckCircle, XCircle, Clock } from 'lucide-react';
import api from '@/services/api';

const BackupManagement = () => {
  const [backupStatus, setBackupStatus] = useState(null);
  const [backupHistory, setBackupHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });


  useEffect(() => {
    loadData();
  }, [pagination.page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statusResponse, historyResponse] = await Promise.all([
        api.get('/backup/status'),
        api.get(`/backup/list?page=${pagination.page}&limit=${pagination.limit}`)
      ]);

      setBackupStatus(statusResponse.data.data);
      setBackupHistory(historyResponse.data.data.data || []);
      setPagination(prev => ({
        ...prev,
        ...historyResponse.data.data.pagination
      }));
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error("Erro ao carregar dados de backup");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    try {
      setCreating(true);
      setShowConfirmDialog(false);

      const response = await api.post('/backup/create', {
        reason: 'Backup manual criado pelo administrador'
      });

      toast.success("Backup criado com sucesso");

      // Recarregar dados
      await loadData();
    } catch (error) {
      console.error('Erro ao criar backup:', error);
      toast.error(error.response?.data?.message || "Erro ao criar backup");
    } finally {
      setCreating(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('pt-BR');
  };

  const formatSize = (size) => {
    if (!size) return 'N/A';
    if (typeof size === 'string') return size;
    
    const units = ['B', 'KB', 'MB', 'GB'];
    let unitIndex = 0;
    let fileSize = size;
    
    while (fileSize >= 1024 && unitIndex < units.length - 1) {
      fileSize /= 1024;
      unitIndex++;
    }
    
    return `${fileSize.toFixed(2)} ${units[unitIndex]}`;
  };

  const getStatusBadge = (status) => {
    const variants = {
      success: { variant: "default", icon: CheckCircle, text: "Sucesso" },
      completed: { variant: "default", icon: CheckCircle, text: "Concluído" },
      error: { variant: "destructive", icon: XCircle, text: "Erro" },
      running: { variant: "secondary", icon: Clock, text: "Executando" }
    };

    const config = variants[status] || variants.success;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.text}
      </Badge>
    );
  };

  const handleDownload = async (backupId) => {
    try {
      // Implementar download do backup
      toast.info("Funcionalidade de download será implementada em breve");
    } catch (error) {
      toast.error("Erro ao baixar backup");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Backup de Dados</h1>
        <p className="text-muted-foreground">
          Gerencie backups do sistema e mantenha seus dados seguros
        </p>
      </div>

      {/* Status do Backup */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Status do Backup
          </CardTitle>
          <CardDescription>
            Informações sobre o sistema de backup automático
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="font-medium">Último backup automático:</span>
              <p className="text-sm text-muted-foreground">
                {formatDate(backupStatus?.lastBackup)}
              </p>
            </div>
            <div className="space-y-2">
              <span className="font-medium">Próximo backup agendado:</span>
              <p className="text-sm text-muted-foreground">
                {backupStatus?.nextBackup || 'Diariamente às 02:00'}
              </p>
            </div>
          </div>

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              ⚠️ O backup não causa indisponibilidade no sistema. É recomendado realizar periodicamente.
            </AlertDescription>
          </Alert>

          <Button
            onClick={() => setShowConfirmDialog(true)}
            disabled={creating}
            className="flex items-center gap-2"
          >
            {creating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Database className="h-4 w-4" />
            )}
            Criar Backup Manual
          </Button>
        </CardContent>
      </Card>

      {/* Histórico de Backups */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Backups</CardTitle>
          <CardDescription>
            Lista de todos os backups criados no sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Tamanho</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Versão</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {backupHistory.map((backup) => (
                <TableRow key={backup.backupId}>
                  <TableCell>{formatDate(backup.timestamp)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {backup.reason === 'manual' ? 'Manual' : 'Automático'}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatSize(backup.totalSize)}</TableCell>
                  <TableCell>{getStatusBadge(backup.status)}</TableCell>
                  <TableCell>{backup.version || 'N/A'}</TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownload(backup.backupId)}
                      className="flex items-center gap-1"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {backupHistory.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum backup encontrado
            </div>
          )}

          {/* Paginação */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Página {pagination.page} de {pagination.pages} ({pagination.total} registros)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page === 1}
                >
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page === pagination.pages}
                >
                  Próxima
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de Confirmação */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Criação de Backup</DialogTitle>
            <DialogDescription>
              Você está prestes a criar um backup manual do sistema. Esta operação pode levar alguns minutos
              dependendo do tamanho dos dados.
              <br /><br />
              O backup incluirá:
              <ul className="list-disc list-inside mt-2">
                <li>Banco de dados completo</li>
                <li>Arquivos de upload</li>
                <li>Configurações do sistema</li>
              </ul>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreateBackup} disabled={creating}>
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Criando...
                </>
              ) : (
                'Confirmar Backup'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BackupManagement;
