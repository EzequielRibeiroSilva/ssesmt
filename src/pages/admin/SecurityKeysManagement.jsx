import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Loader2, RotateCcw, Key, Shield, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import api from '@/services/api';

const SecurityKeysManagement = () => {
  const [keysStatus, setKeysStatus] = useState(null);
  const [rotationHistory, setRotationHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedKeyTypes, setSelectedKeyTypes] = useState(['jwt', 'encryption']);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });


  useEffect(() => {
    loadData();
  }, [pagination.page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statusResponse, historyResponse] = await Promise.all([
        api.get('/key-management/status'),
        api.get(`/key-management/history?page=${pagination.page}&limit=${pagination.limit}`)
      ]);

      setKeysStatus(statusResponse.data.data);
      setRotationHistory(historyResponse.data.data.rotations);
      setPagination(prev => ({
        ...prev,
        ...historyResponse.data.data.pagination
      }));
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error("Erro ao carregar dados das chaves de segurança");
    } finally {
      setLoading(false);
    }
  };

  const handleRotateKeys = async () => {
    try {
      setRotating(true);
      setShowConfirmDialog(false);

      const response = await api.post('/key-management/rotate', {
        keyTypes: selectedKeyTypes
      });

      toast.success(`Chaves rotacionadas com sucesso em ${response.data.data.executionTime}ms`);

      // Recarregar dados
      await loadData();
    } catch (error) {
      console.error('Erro ao rotacionar chaves:', error);
      toast.error(error.response?.data?.message || "Erro ao rotacionar chaves");
    } finally {
      setRotating(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Nunca';
    return new Date(dateString).toLocaleString('pt-BR');
  };

  const getStatusBadge = (status) => {
    const variants = {
      success: { variant: "default", icon: CheckCircle, text: "Sucesso" },
      error: { variant: "destructive", icon: XCircle, text: "Erro" },
      rollback: { variant: "secondary", icon: RotateCcw, text: "Rollback" }
    };

    const config = variants[status] || variants.error;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.text}
      </Badge>
    );
  };

  const getKeyTypeBadge = (keyType) => {
    const variants = {
      jwt: { variant: "outline", text: "JWT" },
      encryption: { variant: "outline", text: "Criptografia" },
      both: { variant: "default", text: "Ambas" }
    };

    const config = variants[keyType] || variants.both;

    return (
      <Badge variant={config.variant}>
        {config.text}
      </Badge>
    );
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
        <h1 className="text-3xl font-bold">Gestão de Chaves de Segurança</h1>
        <p className="text-muted-foreground">
          Gerencie e rotacione as chaves de segurança do sistema de forma segura
        </p>
      </div>

      {/* Status Atual das Chaves */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Status Atual das Chaves
          </CardTitle>
          <CardDescription>
            Informações sobre as últimas rotações das chaves de segurança
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Key className="h-4 w-4" />
                <span className="font-medium">Chave JWT</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Última rotação: {formatDate(keysStatus?.jwtKey?.lastRotation)}
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                <span className="font-medium">Chave de Criptografia</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Última rotação: {formatDate(keysStatus?.encryptionKey?.lastRotation)}
              </p>
            </div>
          </div>

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              ⚠️ Esta operação não causa indisponibilidade no sistema. Todo o processo é seguro, 
              validado e possui rollback automático em caso de falha.
            </AlertDescription>
          </Alert>

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Chaves para rotacionar:</label>
              <div className="flex gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="jwt"
                    checked={selectedKeyTypes.includes('jwt')}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedKeyTypes(prev => [...prev, 'jwt']);
                      } else {
                        setSelectedKeyTypes(prev => prev.filter(type => type !== 'jwt'));
                      }
                    }}
                  />
                  <label htmlFor="jwt" className="text-sm">JWT</label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="encryption"
                    checked={selectedKeyTypes.includes('encryption')}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedKeyTypes(prev => [...prev, 'encryption']);
                      } else {
                        setSelectedKeyTypes(prev => prev.filter(type => type !== 'encryption'));
                      }
                    }}
                  />
                  <label htmlFor="encryption" className="text-sm">Criptografia</label>
                </div>
              </div>
            </div>

            <Button
              onClick={() => setShowConfirmDialog(true)}
              disabled={rotating || selectedKeyTypes.length === 0}
              className="flex items-center gap-2"
            >
              {rotating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              Rotacionar Chaves de Segurança
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Histórico de Rotações */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Rotações</CardTitle>
          <CardDescription>
            Registro de todas as rotações de chaves realizadas no sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Usuário</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tempo</TableHead>
                <TableHead>Erro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rotationHistory.map((rotation) => (
                <TableRow key={rotation.id}>
                  <TableCell>{formatDate(rotation.createdAt)}</TableCell>
                  <TableCell>{rotation.executor?.email || 'N/A'}</TableCell>
                  <TableCell>{getKeyTypeBadge(rotation.keyType)}</TableCell>
                  <TableCell>{getStatusBadge(rotation.status)}</TableCell>
                  <TableCell>
                    {rotation.executionTime ? `${rotation.executionTime}ms` : 'N/A'}
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {rotation.errorMessage || '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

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
            <DialogTitle>Confirmar Rotação de Chaves</DialogTitle>
            <DialogDescription>
              Você está prestes a rotacionar as seguintes chaves de segurança:
              <ul className="list-disc list-inside mt-2">
                {selectedKeyTypes.includes('jwt') && <li>Chave JWT (autenticação)</li>}
                {selectedKeyTypes.includes('encryption') && <li>Chave de Criptografia</li>}
              </ul>
              <br />
              Esta operação é segura e não causará indisponibilidade no sistema.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleRotateKeys} disabled={rotating}>
              {rotating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Rotacionando...
                </>
              ) : (
                'Confirmar Rotação'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SecurityKeysManagement;
