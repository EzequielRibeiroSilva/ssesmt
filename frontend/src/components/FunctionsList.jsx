import React from 'react';
import { Edit, Trash2, Users, Shield } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const FunctionsList = ({ 
  functions, 
  onEdit, 
  onManageEquipments, 
  onDelete,
  refreshKey = 0 
}) => {
  
  const getRiskBadgeVariant = (riskLevel) => {
    switch (riskLevel) {
      case 'baixo': return 'default';
      case 'médio': return 'secondary';
      case 'alto': return 'destructive';
      default: return 'outline';
    }
  };

  const getRiskLevelText = (riskLevel) => {
    if (!riskLevel || riskLevel === 'nao_especificado') {
      return 'Não especificado';
    }
    return riskLevel;
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" key={`functions-list-${refreshKey}`}>
      {functions.map((func) => (
        <Card key={`${func.id}-${refreshKey}-${func.equipmentCount}`} className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-lg">{func.name}</CardTitle>
                <CardDescription className="mt-1">
                  {func.description || 'Sem descrição'}
                </CardDescription>
              </div>
              <Badge variant={getRiskBadgeVariant(func.riskLevel)}>
                {getRiskLevelText(func.riskLevel)}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
              <div className="flex items-center">
                <Users className="mr-1 h-4 w-4" />
                {func.employeeCount || 0} colaborador(es)
              </div>
              <div className="flex items-center">
                <Shield className="mr-1 h-4 w-4" />
                <span style={{ fontWeight: 'bold', color: func.equipmentCount > 0 ? '#16a34a' : '#dc2626' }}>
                  {func.equipmentCount || 0} EPI(s)
                </span>
              </div>
            </div>

            {func.mandatoryCount > 0 && (
              <div className="text-xs text-muted-foreground mb-4">
                {func.mandatoryCount} obrigatório(s)
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(func)}
                className="flex-1"
              >
                <Edit className="mr-1 h-3 w-3" />
                Editar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onManageEquipments(func)}
                className="flex-1"
              >
                <Shield className="mr-1 h-3 w-3" />
                EPIs
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDelete(func)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default FunctionsList;
