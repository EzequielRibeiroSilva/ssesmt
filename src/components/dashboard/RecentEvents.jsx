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
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center space-x-2">
              <Clock className="h-5 w-5 text-blue-600" />
              <span>Eventos Recentes</span>
            </CardTitle>
            <CardDescription>
              Mudanças e eventos de colaboradores
            </CardDescription>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleViewEmployees}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Ver Funcionários
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Resumo dos eventos */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <div className="text-lg font-bold text-blue-600">{stats.todayEvents || 0}</div>
            <div className="text-xs text-blue-600">Hoje</div>
          </div>
          <div className="text-center p-3 bg-purple-50 rounded-lg">
            <div className="text-lg font-bold text-purple-600">{stats.weekEvents || 0}</div>
            <div className="text-xs text-purple-600">Esta Semana</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-lg font-bold text-gray-600">{stats.totalEvents || 0}</div>
            <div className="text-xs text-gray-600">Total</div>
          </div>
        </div>

        {/* Lista de eventos */}
        {events.length === 0 ? (
          <div className="text-center py-8">
            <Clock className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-muted-foreground">Nenhum evento recente</p>
            <p className="text-xs text-muted-foreground mt-1">Eventos de colaboradores aparecerão aqui</p>
          </div>
        ) : (
          <div className="space-y-3">
            {events.slice(0, 6).map((event, index) => {
              const eventIcon = getEventIcon(event.eventType);
              const eventBadge = getEventBadge(event.eventType);
              const Icon = eventIcon.icon;
              
              return (
                <div 
                  key={index} 
                  className="flex items-center space-x-3 p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => handleViewEmployee(event.employeeId)}
                >
                  {/* Ícone do evento */}
                  <div className={`p-2 rounded-full ${eventIcon.bgColor}`}>
                    <Icon className={`h-4 w-4 ${eventIcon.color}`} />
                  </div>

                  {/* Informações do evento */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium truncate">
                        {event.employeeName || 'Nome não informado'}
                      </span>
                      <Badge variant={eventBadge.variant} className="text-xs">
                        {getEventLabel(event.eventType)}
                      </Badge>
                    </div>
                    
                    <div className="text-sm text-muted-foreground mt-1">
                      {event.description || event.reason || 'Sem descrição'}
                    </div>
                    
                    {/* Informações adicionais baseadas no tipo de evento */}
                    {event.eventType === 'mudanca_funcao' && event.newValue && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Nova função: {event.newValue}
                      </div>
                    )}
                    
                    {event.eventType === 'mudanca_setor' && event.newValue && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Novo setor: {event.newValue}
                      </div>
                    )}
                    
                    {event.eventType === 'transferencia_unidade' && event.newValue && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Nova unidade: {event.newValue}
                      </div>
                    )}
                  </div>

                  {/* Data do evento */}
                  <div className="text-xs text-muted-foreground text-right">
                    {formatDate(event.eventDate || event.createdAt)}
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
