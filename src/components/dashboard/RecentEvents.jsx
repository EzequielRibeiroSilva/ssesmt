import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Clock, 
  User, 
  UserPlus, 
  UserMinus, 
  UserCheck, 
  ArrowRightLeft,
  Building2,
  ExternalLink
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const RecentEvents = ({ data }) => {
  const navigate = useNavigate();
  
  // Dados padrão caso não haja dados
  const defaultData = {
    events: [],
    totalEvents: 0,
    todayEvents: 0,
    weekEvents: 0
  };

  const stats = data?.data || defaultData;
  const events = stats.events || [];

  // Função para obter ícone baseado no tipo de evento
  const getEventIcon = (eventType) => {
    switch (eventType) {
      case 'admissao':
        return { icon: UserPlus, color: 'text-green-600', bgColor: 'bg-green-100' };
      case 'demissao':
        return { icon: UserMinus, color: 'text-red-600', bgColor: 'bg-red-100' };
      case 'afastamento':
        return { icon: UserCheck, color: 'text-yellow-600', bgColor: 'bg-yellow-100' };
      case 'retorno':
        return { icon: UserCheck, color: 'text-blue-600', bgColor: 'bg-blue-100' };
      case 'mudanca_funcao':
        return { icon: ArrowRightLeft, color: 'text-purple-600', bgColor: 'bg-purple-100' };
      case 'mudanca_setor':
        return { icon: Building2, color: 'text-indigo-600', bgColor: 'bg-indigo-100' };
      case 'transferencia_unidade':
        return { icon: Building2, color: 'text-orange-600', bgColor: 'bg-orange-100' };
      default:
        return { icon: User, color: 'text-gray-600', bgColor: 'bg-gray-100' };
    }
  };

  // Função para obter label do tipo de evento
  const getEventLabel = (eventType) => {
    const labels = {
      'admissao': 'Admissão',
      'demissao': 'Demissão',
      'afastamento': 'Afastamento',
      'retorno': 'Retorno',
      'mudanca_funcao': 'Mudança de Função',
      'mudanca_setor': 'Mudança de Setor',
      'transferencia_unidade': 'Transferência de Unidade'
    };
    return labels[eventType] || 'Evento';
  };

  // Função para obter cor do badge baseado no tipo
  const getEventBadge = (eventType) => {
    switch (eventType) {
      case 'admissao':
        return { variant: 'default', label: 'Admissão' };
      case 'demissao':
        return { variant: 'destructive', label: 'Demissão' };
      case 'afastamento':
        return { variant: 'secondary', label: 'Afastamento' };
      case 'retorno':
        return { variant: 'default', label: 'Retorno' };
      case 'mudanca_funcao':
      case 'mudanca_setor':
      case 'transferencia_unidade':
        return { variant: 'outline', label: 'Mudança' };
      default:
        return { variant: 'outline', label: 'Evento' };
    }
  };

  // Função para formatar data
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Hoje';
    if (diffDays === 1) return 'Ontem';
    if (diffDays < 7) return `${diffDays} dias atrás`;
    return date.toLocaleDateString('pt-BR');
  };

  // Navegar para página de funcionários
  const handleViewEmployees = () => {
    navigate('/employees');
  };

  // Navegar para histórico do colaborador
  const handleViewEmployee = (employeeId) => {
    navigate(`/employees-epi-history/${employeeId}`);
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold flex items-center space-x-2">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Clock className="h-4 w-4 text-primary" />
              </div>
              <span>Eventos Recentes</span>
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {stats.todayEvents || 0} hoje • {stats.weekEvents || 0} esta semana
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleViewEmployees}
            className="font-medium"
          >
            <ExternalLink className="h-4 w-4 mr-1" />
            Ver Todos
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0">

        {/* Lista de eventos - Compacta */}
        {events.length === 0 ? (
          <div className="text-center py-6">
            <div className="p-3 rounded-full bg-primary/10 w-fit mx-auto mb-3">
              <Clock className="h-6 w-6 text-primary/60" />
            </div>
            <p className="text-sm font-medium text-foreground">Nenhum evento recente</p>
            <p className="text-xs text-muted-foreground mt-1">Eventos aparecerão aqui</p>
          </div>
        ) : (
          <div className="space-y-2">
            {events.slice(0, 4).map((event, index) => {
              const eventIcon = getEventIcon(event.eventType);
              const eventBadge = getEventBadge(event.eventType);
              const Icon = eventIcon.icon;

              return (
                <div
                  key={index}
                  className="flex items-center space-x-3 p-3 border border-border/50 rounded-xl hover:shadow-sm transition-all duration-200 cursor-pointer"
                  onClick={() => handleViewEmployee(event.employeeId)}
                >
                  {/* Ícone do evento */}
                  <div className={`p-2 rounded-lg ${eventIcon.bgColor}`}>
                    <Icon className={`h-4 w-4 ${eventIcon.color}`} />
                  </div>

                  {/* Informações do evento */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {event.employeeName || 'Nome não informado'}
                      </span>
                      <Badge variant={eventBadge.variant} className="text-xs font-medium">
                        {getEventLabel(event.eventType)}
                      </Badge>
                    </div>

                    <div className="text-xs font-medium text-muted-foreground">
                      {formatDate(event.eventDate || event.createdAt)}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Mostrar mais eventos se houver */}
            {events.length > 6 && (
              <div className="text-center pt-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleViewEmployees}
                  className="text-muted-foreground"
                >
                  Ver mais {events.length - 6} evento{events.length - 6 > 1 ? 's' : ''}
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RecentEvents;
