import React from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Filter, RotateCcw } from "lucide-react";

const PlanningFilters = ({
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
            <Filter className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Filtros de Planejamento</h3>
            <p className="text-sm text-muted-foreground">
              Selecione o período e critérios para o planejamento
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



        {/* Validação de Datas */}
        {filters.startDate && filters.endDate && new Date(filters.startDate) > new Date(filters.endDate) && (
          <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-sm text-destructive">
              A data de início deve ser anterior à data de fim.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

PlanningFilters.propTypes = {
  filters: PropTypes.shape({
    startDate: PropTypes.string,
    endDate: PropTypes.string,
    equipmentType: PropTypes.string,
    sector: PropTypes.string,
    employeeName: PropTypes.string,
    status: PropTypes.string
  }).isRequired,
  onFiltersChange: PropTypes.func.isRequired,
  loading: PropTypes.bool,
  onApplyFilters: PropTypes.func.isRequired,
  onResetFilters: PropTypes.func.isRequired
};

export default PlanningFilters;
