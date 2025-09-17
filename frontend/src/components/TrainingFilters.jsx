import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, GraduationCap, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

const TrainingFilters = ({
  filters,
  onFiltersChange,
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
      const formattedDate = date.toISOString().split('T')[0];
      handleFilterChange(key, formattedDate);
    } else {
      handleFilterChange(key, null);
    }
    
    // Fechar o popover correspondente
    if (key === 'startDate') {
      setStartDateOpen(false);
    } else if (key === 'endDate') {
      setEndDateOpen(false);
    }
  };

  const parseDate = (dateString) => {
    if (!dateString) return undefined;
    return new Date(dateString);
  };

  const formatDateForDisplay = (dateString) => {
    if (!dateString) return "Selecione uma data";
    return new Date(dateString).toLocaleDateString('pt-BR');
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
