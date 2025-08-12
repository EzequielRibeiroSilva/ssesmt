import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, AlertTriangle } from 'lucide-react';
import { renewalUtils } from '@/services/trainingRenewal.service';

const RenewableTrainingCard = ({ 
  training, 
  isSelected, 
  onSelect, 
  disabled = false 
}) => {
  const handleSelect = () => {
    if (!disabled) {
      onSelect(training.id);
    }
  };

  return (
    <Card 
      className={`
        border-amber-200 bg-amber-50 transition-all duration-200 cursor-pointer
        ${isSelected ? 'ring-2 ring-amber-400 border-amber-400' : 'hover:border-amber-300'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
      onClick={handleSelect}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            {/* Cabeçalho do treinamento */}
            <div className="flex items-start space-x-3">
              <Checkbox 
                checked={isSelected}
                onChange={handleSelect}
                disabled={disabled}
                className="mt-1 border-amber-400 data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500"
              />
              
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-amber-800 truncate">
                  {training.trainingName}
                </h4>
                
                {/* Categoria */}
                <div className="flex items-center space-x-2 mt-1">
                  <Badge 
                    variant="outline" 
                    className="bg-amber-100 text-amber-700 border-amber-300 text-xs"
                  >
                    {training.trainingCategory}
                  </Badge>
                </div>

                {/* Informações de data */}
                <div className="flex items-center space-x-4 mt-2 text-sm text-amber-600">
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Realizado: {new Date(training.trainingDate).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-1">
                    <Clock className="h-4 w-4" />
                    <span>
                      Venceu: {new Date(training.expirationDate).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>

                {/* Status de vencimento */}
                <div className="flex items-center space-x-2 mt-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span className="text-sm font-medium text-amber-700">
                    Vencido há {renewalUtils.formatDaysExpired(training.daysExpired)}
                  </span>
                </div>

                {/* Instrutor */}
                {training.instructorName && (
                  <div className="mt-2 text-xs text-amber-600">
                    <span className="font-medium">Instrutor:</span> {training.instructorName}
                  </div>
                )}

                {/* Observações */}
                {training.notes && (
                  <div className="mt-2 text-xs text-amber-600">
                    <span className="font-medium">Obs:</span> {training.notes}
                  </div>
                )}
              </div>
            </div>

            {/* Indicador de seleção */}
            {isSelected && (
              <div className="mt-3 p-2 bg-amber-100 border border-amber-300 rounded-md">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                  <span className="text-xs font-medium text-amber-700">
                    Este treinamento será renovado
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RenewableTrainingCard;
