import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  Filter,
  RotateCcw,
  CheckCircle,
  Clock,
  AlertTriangle,
  XCircle,
  X
} from 'lucide-react';

const TrainingFilters = ({
  filters,
  onFilterChange,
  onSearch,
  onClearFilters,
  stats,
  hasInteractedWithFilters
}) => {
  const [searchTerm, setSearchTerm] = useState(filters.search || '');

  const handleSearchSubmit = () => {
    onSearch(searchTerm);
  };

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearchSubmit();
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    onSearch('');
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    onClearFilters();
  };

  const statusFilters = useMemo(() => [
    {
      key: 'all',
      label: 'Todos',
      icon: Filter,
      color: 'bg-muted text-muted-foreground hover:bg-muted/80',
      count: stats?.totalEmployees || 0
    },
    {
      key: 'good',
      label: 'Em Dia',
      icon: CheckCircle,
      color: 'bg-primary/10 text-primary hover:bg-primary/20 border-primary/20',
      count: stats?.good || 0
    },
    {
      key: 'attention',
      label: 'Atenção',
      icon: Clock,
      color: 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100 border-yellow-200',
      count: stats?.attention || 0
    },
    {
      key: 'urgent',
      label: 'Urgente',
      icon: AlertTriangle,
      color: 'bg-orange-50 text-orange-700 hover:bg-orange-100 border-orange-200',
      count: stats?.urgent || 0
    },
    {
      key: 'critical',
      label: 'Vencidos',
      icon: XCircle,
      color: 'bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20',
      count: stats?.critical || 0
    }
  ], [stats]);

  return (
    <div className="space-y-4">
      {/* Busca */}
      <div className="space-y-2">
        <Label htmlFor="search" className="text-sm font-medium">
          Buscar Colaborador
        </Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="search"
              placeholder="Digite o nome ou matrícula do colaborador..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleSearchKeyPress}
              className="pl-10 pr-10 h-10"
            />
            {searchTerm && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearSearch}
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          <Button
            onClick={handleSearchSubmit}
            className="h-10 px-4"
            disabled={!searchTerm.trim()}
          >
            <Search className="h-4 w-4 mr-2" />
            Pesquisar
          </Button>
        </div>
      </div>

      {/* Filtros Rápidos por Status */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">
          Filtrar por Status
        </Label>
        <div className="flex flex-wrap gap-2">
          {statusFilters.map((filter) => {
            const IconComponent = filter.icon;
            // Correção: Para o filtro "Todos" (key='all'), deve estar ativo quando filters.status está vazio
            // Para outros filtros, deve estar ativo quando filters.status === filter.key
            const isActive = filter.key === 'all' ? !filters.status : filters.status === filter.key;

            // Log removido para evitar spam no console
            
            return (
              <Button
                key={filter.key}
                variant={isActive ? "default" : "outline"}
                size="sm"
                onClick={() => onFilterChange('status', filter.key === 'all' ? '' : filter.key)}
                className={`${filter.color} ${isActive ? 'ring-2 ring-primary/20' : ''} transition-all`}
              >
                <IconComponent className="h-4 w-4 mr-2" />
                <span>{filter.label}</span>
                {filter.count > 0 && (
                  <Badge 
                    variant="secondary" 
                    className="ml-2 text-xs bg-white/20 text-current border-0"
                  >
                    {filter.count}
                  </Badge>
                )}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Botão Limpar Filtros */}
      {(filters.search || filters.status || hasInteractedWithFilters) && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearFilters}
            className="text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Limpar Filtros
          </Button>
        </div>
      )}

      {/* Indicador de Filtros Ativos */}
      {(filters.search || filters.status) && (
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <Filter className="h-4 w-4" />
          <span>Filtros ativos:</span>
          {filters.search && (
            <Badge variant="outline" className="text-xs">
              Busca: "{filters.search}"
            </Badge>
          )}
          {filters.status && (
            <Badge variant="outline" className="text-xs">
              Status: {statusFilters.find(f => f.key === filters.status)?.label}
            </Badge>
          )}
        </div>
      )}
    </div>
  );
};

export default TrainingFilters;
