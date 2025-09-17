import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Clock,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  User,
  Calendar,
  ExternalLink
} from 'lucide-react';

const ConfirmationsList = ({ confirmations, loading, onResend }) => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [resendingId, setResendingId] = useState(null);
  const itemsPerPage = 10;

  // Filtrar confirmações
  const filteredConfirmations = useMemo(() => {
    return confirmations.filter(confirmation => {
      const statusMatch = statusFilter === 'all' || confirmation.status === statusFilter;
      const typeMatch = typeFilter === 'all' || confirmation.type === typeFilter;
      return statusMatch && typeMatch;
    });
  }, [confirmations, statusFilter, typeFilter]);

  // Paginação
  const totalPages = Math.ceil(filteredConfirmations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentConfirmations = filteredConfirmations.slice(startIndex, endIndex);

  // Funções auxiliares
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { label: 'Pendente', variant: 'secondary', icon: Clock },
      confirmed: { label: 'Confirmado', variant: 'default', icon: CheckCircle },
      expired: { label: 'Expirado', variant: 'destructive', icon: AlertTriangle },
      failed: { label: 'Falhou', variant: 'destructive', icon: AlertTriangle }
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getTypeBadge = (type) => {
    const typeConfig = {
      EPI: { label: 'EPI', className: 'bg-blue-100 text-blue-800' },
      TRAINING: { label: 'Treinamento', className: 'bg-green-100 text-green-800' },
      FICHA: { label: 'Ficha', className: 'bg-purple-100 text-purple-800' },
      ALERT: { label: 'Alerta', className: 'bg-orange-100 text-orange-800' },
      AUDIT: { label: 'Auditoria', className: 'bg-gray-100 text-gray-800' }
    };

    const config = typeConfig[type] || typeConfig.EPI;

    return (
      <Badge className={config.className}>
        {config.label}
      </Badge>
    );
  };

  const handleResend = async (confirmationId) => {
    setResendingId(confirmationId);
    await onResend(confirmationId);
    setResendingId(null);
  };

  if (loading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Lista de Confirmações</CardTitle>
          <CardDescription>Carregando confirmações...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-[250px]" />
                  <Skeleton className="h-4 w-[200px]" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle className="text-lg font-semibold">Lista de Confirmações</CardTitle>
            <CardDescription className="text-muted-foreground">
              {filteredConfirmations.length} {filteredConfirmations.length === 1 ? 'confirmação encontrada' : 'confirmações encontradas'}
            </CardDescription>
          </div>

          {/* Filtros */}
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[140px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="confirmed">Confirmado</SelectItem>
                <SelectItem value="expired">Expirado</SelectItem>
                <SelectItem value="failed">Falhou</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-[140px]">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="EPI">EPI</SelectItem>
                <SelectItem value="TRAINING">Treinamento</SelectItem>
                <SelectItem value="FICHA">Ficha</SelectItem>
                <SelectItem value="ALERT">Alerta</SelectItem>
                <SelectItem value="AUDIT">Auditoria</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {filteredConfirmations.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
              <User className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Nenhuma confirmação encontrada
            </h3>
            <p className="text-muted-foreground max-w-sm mx-auto">
              {statusFilter !== 'all' || typeFilter !== 'all' 
                ? 'Tente alterar os filtros para ver mais resultados'
                : 'As confirmações aparecerão aqui quando forem enviadas'
              }
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/50">
                <TableHead className="font-semibold text-foreground">Colaborador</TableHead>
                <TableHead className="font-semibold text-foreground">Tipo</TableHead>
                <TableHead className="font-semibold text-foreground">Status</TableHead>
                <TableHead className="font-semibold text-foreground">Enviado em</TableHead>
                <TableHead className="font-semibold text-foreground">Confirmado em</TableHead>
                <TableHead className="w-[100px] font-semibold text-foreground">Reenviar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentConfirmations.map((confirmation) => (
                <TableRow key={confirmation.id} className="border-b border-border/30">
                  <TableCell>
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-primary/10 rounded-full">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <div className="font-medium text-foreground">
                          {confirmation.Employee?.name || 'Nome não disponível'}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Mat: {confirmation.Employee?.matricula || 'N/A'}
                        </div>
                        {confirmation.Employee?.unit?.name && (
                          <div className="text-xs text-muted-foreground">
                            {confirmation.Employee.unit.name}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{getTypeBadge(confirmation.type)}</TableCell>
                  <TableCell>{getStatusBadge(confirmation.status)}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>{formatDate(confirmation.createdAt)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-muted-foreground">
                      {confirmation.confirmedAt ? formatDate(confirmation.confirmedAt) : '-'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-1">
                      {(confirmation.status === 'pending' || confirmation.status === 'expired') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleResend(confirmation.id)}
                          disabled={resendingId === confirmation.id}
                          className="font-medium"
                          title={confirmation.status === 'expired' ? 'Reenviar confirmação expirada' : 'Reenviar confirmação'}
                        >
                          {resendingId === confirmation.id ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <ExternalLink className="h-4 w-4" />
                          )}
                        </Button>
                      )}

                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {/* Paginação */}
      {filteredConfirmations.length > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t bg-background px-6 pb-6">
          <div className="text-sm text-muted-foreground font-medium">
            Mostrando {startIndex + 1} a {Math.min(endIndex, filteredConfirmations.length)} de {filteredConfirmations.length} registros
          </div>

          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="font-medium"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Anterior
            </Button>

            <div className="flex items-center space-x-1">
              {[...Array(Math.min(totalPages, 5))].map((_, i) => {
                const pageNum = i + 1;
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(pageNum)}
                    className="w-8 h-8 p-0 font-medium"
                  >
                    {pageNum}
                  </Button>
                );
              })}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="font-medium"
            >
              Próximo
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

export default ConfirmationsList;
