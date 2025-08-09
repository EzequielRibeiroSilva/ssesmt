import React, { useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Package, Users, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { ptBR } from "date-fns/locale";

const PlanningTimeline = ({ data, loading = false }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Gerar calendário do mês atual
  const monthData = useMemo(() => {
    if (!data || !data.byDate) return [];
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // Primeiro e último dia do mês
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    // Dias da semana anterior para completar a primeira semana
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    // Dias da próxima semana para completar a última semana
    const endDate = new Date(lastDay);
    endDate.setDate(endDate.getDate() + (6 - lastDay.getDay()));
    
    const days = [];
    const current = new Date(startDate);
    
    while (current <= endDate) {
      const dateStr = current.toISOString().split('T')[0];
      const dayData = data.byDate.find(d => d.date === dateStr);
      
      days.push({
        date: new Date(current),
        dateStr,
        isCurrentMonth: current.getMonth() === month,
        isToday: current.toDateString() === new Date().toDateString(),
        replacements: dayData ? dayData.replacements : [],
        count: dayData ? dayData.replacements.length : 0
      });
      
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  }, [data, currentDate]);
  
  const navigateMonth = (direction) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + direction);
      return newDate;
    });
  };
  
  const formatMonthYear = (date) => {
    return date.toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric'
    });
  };
  
  const formatDay = (date) => {
    return date.getDate();
  };
  
  const getDayColor = (count) => {
    if (count === 0) return 'bg-muted/30';
    if (count <= 2) return 'bg-blue-100 text-blue-800';
    if (count <= 5) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };
  
  if (loading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="p-8">
          <div className="flex items-center justify-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="text-muted-foreground">Carregando cronograma...</span>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  if (!data || !data.byDate || data.byDate.length === 0) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="p-8">
          <div className="flex flex-col items-center space-y-4 text-center">
            <div className="p-4 rounded-full bg-muted/50 w-fit">
              <Calendar className="h-12 w-12 text-muted-foreground/50" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">
                Nenhuma reposição encontrada
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Não há EPIs programados para reposição no período selecionado.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <div className="space-y-6">
      {/* Header do Cronograma */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  Cronograma de Reposições
                </CardTitle>
                <CardDescription>
                  Visualização mensal das reposições programadas
                </CardDescription>
              </div>
            </div>
            
            {/* Navegação do Mês */}
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateMonth(-1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              <div className="text-center min-w-[150px]">
                <h3 className="font-semibold capitalize">
                  {formatMonthYear(currentDate)}
                </h3>
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateMonth(1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>
      
      {/* Calendário */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          {/* Cabeçalho dos dias da semana */}
          <div className="grid grid-cols-7 gap-2 mb-4">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
              <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2">
                {day}
              </div>
            ))}
          </div>
          
          {/* Dias do mês */}
          <div className="grid grid-cols-7 gap-2">
            {monthData.map((day, index) => (
              <div
                key={index}
                className={`
                  relative p-3 rounded-lg border transition-all duration-200 hover:shadow-md cursor-pointer
                  ${day.isCurrentMonth ? 'bg-background' : 'bg-muted/30'}
                  ${day.isToday ? 'ring-2 ring-primary' : ''}
                  ${day.count > 0 ? 'border-primary/30' : 'border-border'}
                `}
              >
                {/* Número do dia */}
                <div className="flex items-center justify-between mb-2">
                  <span className={`
                    text-sm font-medium
                    ${day.isCurrentMonth ? 'text-foreground' : 'text-muted-foreground'}
                    ${day.isToday ? 'text-primary font-bold' : ''}
                  `}>
                    {formatDay(day.date)}
                  </span>
                  
                  {/* Badge de quantidade */}
                  {day.count > 0 && (
                    <Badge 
                      variant="secondary" 
                      className={`text-xs px-1.5 py-0.5 ${getDayColor(day.count)}`}
                    >
                      {day.count}
                    </Badge>
                  )}
                </div>
                
                {/* Indicadores de reposições */}
                {day.count > 0 && (
                  <div className="space-y-1">
                    {day.replacements.slice(0, 3).map((replacement, idx) => (
                      <div
                        key={idx}
                        className="text-xs p-1 rounded bg-primary/10 text-primary truncate"
                        title={`${replacement.employeeName} - ${replacement.equipmentDescription}`}
                      >
                        {replacement.employeeName.split(' ')[0]}
                      </div>
                    ))}
                    
                    {day.count > 3 && (
                      <div className="text-xs text-muted-foreground text-center">
                        +{day.count - 3} mais
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      
      {/* Legenda */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 rounded bg-blue-100"></div>
                <span className="text-sm text-muted-foreground">1-2 reposições</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 rounded bg-yellow-100"></div>
                <span className="text-sm text-muted-foreground">3-5 reposições</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 rounded bg-red-100"></div>
                <span className="text-sm text-muted-foreground">6+ reposições</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Clique em um dia para ver detalhes</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

PlanningTimeline.propTypes = {
  data: PropTypes.shape({
    summary: PropTypes.shape({
      totalReplacements: PropTypes.number,
      uniqueEmployees: PropTypes.number,
      equipmentTypes: PropTypes.number
    }),
    byDate: PropTypes.arrayOf(PropTypes.shape({
      date: PropTypes.string.isRequired,
      replacements: PropTypes.arrayOf(PropTypes.shape({
        employeeName: PropTypes.string.isRequired,
        employeeMatricula: PropTypes.string.isRequired,
        sector: PropTypes.string,
        unitName: PropTypes.string.isRequired,
        equipmentDescription: PropTypes.string.isRequired,
        equipmentCA: PropTypes.string.isRequired,
        protectionType: PropTypes.string,
        quantity: PropTypes.number.isRequired
      })).isRequired
    })).isRequired
  }),
  loading: PropTypes.bool
};

export default PlanningTimeline;
