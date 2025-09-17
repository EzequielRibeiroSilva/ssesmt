import React from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GraduationCap, RotateCcw } from "lucide-react";

const TrainingFilters = ({
  filters,
  onFiltersChange,
  loading = false,
  onApplyFilters,
  onResetFilters
}) => {
  const handleFilterChange = (key, value) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 rounded-lg bg-primary/10">
            <GraduationCap className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Filtros de Treinamentos</h3>
            <p className="text-sm text-muted-foreground">
              Selecione o período para cronograma de treinamentos
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          {/* Data Início */}
          <div className="space-y-2">
            <Label htmlFor="startDate" className="text-sm font-medium">
              Data Início
            </Label>
            <Input
              id="startDate"
              type="date"
              value={filters.startDate || ''}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              disabled={loading}
              className="w-full"
            />
          </div>

          {/* Data Fim */}
          <div className="space-y-2">
            <Label htmlFor="endDate" className="text-sm font-medium">
              Data Fim
            </Label>
            <Input
              id="endDate"
              type="date"
              value={filters.endDate || ''}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              disabled={loading}
              className="w-full"
            />
          </div>

          {/* Botões de Ação */}
          <div className="space-y-2">
            <Label className="text-sm font-medium opacity-0">
              Ações
            </Label>
            <div className="flex space-x-2">
              <Button
                onClick={onApplyFilters}
                disabled={loading || !filters.startDate || !filters.endDate}
                className="flex-1 bg-[#1D493C] hover:bg-[#1D493C]/90 text-white"
                size="sm"
              >
                {loading ? "Carregando..." : "Aplicar"}
              </Button>
              <Button
                variant="outline"
                onClick={onResetFilters}
                disabled={loading}
                size="sm"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

TrainingFilters.propTypes = {
  filters: PropTypes.shape({
    startDate: PropTypes.string,
    endDate: PropTypes.string
  }).isRequired,
  onFiltersChange: PropTypes.func.isRequired,
  loading: PropTypes.bool,
  onApplyFilters: PropTypes.func.isRequired,
  onResetFilters: PropTypes.func.isRequired
};

export default TrainingFilters;
