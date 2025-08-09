import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Filter, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

const PlanningFilters = ({
  filters,
  onFiltersChange,
  units = [],
  loading = false,
  onApplyFilters,
  onResetFilters
}) => {
  // Estados para controlar os popovers dos calendários
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [endDateOpen, setEndDateOpen] = useState(false);


  
  const handleFilterChange = (key, value) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  const handleDateSelect = (key, date) => {
    if (date) {
      // Corrigir problema de fuso horário - usar data local
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;

      handleFilterChange(key, formattedDate);

      // Fechar o popover correspondente
      if (key === 'startDate') {
        setStartDateOpen(false);
      } else if (key === 'endDate') {
        setEndDateOpen(false);
      }
    }
  };

  const formatDateForDisplay = (dateString) => {
    if (!dateString) return 'Selecione a data';
    // Corrigir problema de fuso horário - usar data local
    const [year, month, day] = dateString.split('-');
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('pt-BR');
  };

  const parseDate = (dateString) => {
    if (!dateString) return undefined;
    // Corrigir problema de fuso horário - usar data local
    const [year, month, day] = dateString.split('-');
    return new Date(year, month - 1, day);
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          {/* Data Início */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Data Início
            </Label>
            <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !filters.startDate && "text-muted-foreground"
                  )}
                  disabled={loading}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formatDateForDisplay(filters.startDate)}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={parseDate(filters.startDate)}
                  onSelect={(date) => handleDateSelect('startDate', date)}
                  initialFocus
                  className="rounded-lg border shadow-sm"
                  classNames={{
                    day_selected: "bg-[#1D493C] text-white hover:bg-[#1D493C] hover:text-white focus:bg-[#1D493C] focus:text-white",
                    day_today: "bg-[#1D493C]/10 text-[#1D493C] font-semibold"
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Data Fim */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Data Fim
            </Label>
            <Popover open={endDateOpen} onOpenChange={setEndDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !filters.endDate && "text-muted-foreground"
                  )}
                  disabled={loading}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formatDateForDisplay(filters.endDate)}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={parseDate(filters.endDate)}
                  onSelect={(date) => handleDateSelect('endDate', date)}
                  initialFocus
                  className="rounded-lg border shadow-sm"
                  classNames={{
                    day_selected: "bg-[#1D493C] text-white hover:bg-[#1D493C] hover:text-white focus:bg-[#1D493C] focus:text-white",
                    day_today: "bg-[#1D493C]/10 text-[#1D493C] font-semibold"
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Unidade */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Unidade
            </Label>
            <Select
              value={filters.unitId || "all"}
              onValueChange={(value) => handleFilterChange('unitId', value === "all" ? null : value)}
              disabled={loading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todas as unidades" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as unidades</SelectItem>
                {units.map((unit) => (
                  <SelectItem key={unit.id} value={unit.id}>
                    {unit.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
    unitId: PropTypes.string,
    equipmentType: PropTypes.string,
    sector: PropTypes.string,
    employeeName: PropTypes.string,
    status: PropTypes.string
  }).isRequired,
  onFiltersChange: PropTypes.func.isRequired,
  units: PropTypes.array,
  loading: PropTypes.bool,
  onApplyFilters: PropTypes.func.isRequired,
  onResetFilters: PropTypes.func.isRequired
};

export default PlanningFilters;
