import PropTypes from 'prop-types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const EmployeeEventItem = ({ event }) => {
  // Mapear tipos de evento para textos e cores
  const eventConfig = {
    function_change: {
      label: 'MUDANÇA DE FUNÇÃO',
      bgColor: 'bg-blue-50',
      borderColor: 'border-l-blue-500',
      textColor: 'text-blue-700'
    },
    sector_change: {
      label: 'MUDANÇA DE SETOR',
      bgColor: 'bg-green-50',
      borderColor: 'border-l-green-500',
      textColor: 'text-green-700'
    },
    status_change: {
      label: 'MUDANÇA DE STATUS',
      bgColor: 'bg-orange-50',
      borderColor: 'border-l-orange-500',
      textColor: 'text-orange-700'
    },
    unit_transfer: {
      label: 'TRANSFERÊNCIA DE UNIDADE',
      bgColor: 'bg-purple-50',
      borderColor: 'border-l-purple-500',
      textColor: 'text-purple-700'
    }
  };

  const config = eventConfig[event.eventType] || {
    label: 'EVENTO',
    bgColor: 'bg-gray-50',
    borderColor: 'border-l-gray-500',
    textColor: 'text-gray-700'
  };

  const formatDate = (dateString) => {
    return format(new Date(dateString), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  };

  return (
    <div className={`p-4 rounded-lg border-l-4 ${config.bgColor} ${config.borderColor} mb-4`}>
      {/* Header do evento */}
      <div className="flex items-center justify-between mb-2">
        <div className={`font-semibold text-sm ${config.textColor}`}>
          {config.label}
        </div>
        <div className="text-xs text-muted-foreground">
          {formatDate(event.eventDate)}
        </div>
      </div>

      {/* Detalhes da mudança */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-medium text-muted-foreground">De:</span>
            <div className="mt-1 p-2 bg-white rounded border text-gray-700">
              {event.previousValue}
            </div>
          </div>
          <div>
            <span className="font-medium text-muted-foreground">Para:</span>
            <div className="mt-1 p-2 bg-white rounded border text-gray-700">
              {event.newValue}
            </div>
          </div>
        </div>

        {/* Motivo */}
        <div>
          <span className="font-medium text-muted-foreground text-sm">Motivo:</span>
          <div className="mt-1 p-2 bg-white rounded border text-sm text-gray-700">
            {event.reason}
          </div>
        </div>

        {/* Informações do criador */}
        {event.creator && (
          <div className="text-xs text-muted-foreground pt-2 border-t">
            Registrado por: {event.creator.name || event.creator.email}
          </div>
        )}
      </div>
    </div>
  );
};

EmployeeEventItem.propTypes = {
  event: PropTypes.shape({
    id: PropTypes.string.isRequired,
    eventType: PropTypes.string.isRequired,
    previousValue: PropTypes.string.isRequired,
    newValue: PropTypes.string.isRequired,
    reason: PropTypes.string.isRequired,
    eventDate: PropTypes.string.isRequired,
    creator: PropTypes.shape({
      name: PropTypes.string,
      email: PropTypes.string
    })
  }).isRequired
};

export default EmployeeEventItem;
