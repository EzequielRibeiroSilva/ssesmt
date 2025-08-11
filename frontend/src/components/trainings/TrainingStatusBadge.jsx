import React from 'react';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  XCircle 
} from 'lucide-react';

const TrainingStatusBadge = ({ status, daysUntilExpiration, size = 'default' }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'active':
        return {
          icon: CheckCircle,
          text: `Válido por ${daysUntilExpiration} dias`,
          className: 'bg-primary/10 text-primary border-primary/20'
        };
      case 'expiring_month':
        return {
          icon: Clock,
          text: `Vence em ${daysUntilExpiration} dias`,
          className: 'bg-yellow-50 text-yellow-700 border-yellow-200'
        };
      case 'expiring_soon':
        return {
          icon: AlertTriangle,
          text: `Vence em ${daysUntilExpiration} dias`,
          className: 'bg-orange-50 text-orange-700 border-orange-200'
        };
      case 'expired':
        return {
          icon: XCircle,
          text: `Vencido há ${Math.abs(daysUntilExpiration)} dias`,
          className: 'bg-destructive/10 text-destructive border-destructive/20'
        };
      default:
        return {
          icon: Clock,
          text: 'Status desconhecido',
          className: 'bg-muted text-muted-foreground border-border'
        };
    }
  };

  const config = getStatusConfig();
  const IconComponent = config.icon;
  const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';

  return (
    <Badge 
      variant="outline" 
      className={`${config.className} ${size === 'sm' ? 'text-xs' : 'text-sm'} font-medium`}
    >
      <IconComponent className={`${iconSize} mr-1`} />
      {config.text}
    </Badge>
  );
};

export default TrainingStatusBadge;
