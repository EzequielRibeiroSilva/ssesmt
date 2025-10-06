import React, { useState, useEffect } from 'react';
import { limitDescription } from '@/utils/textUtils';
import { formatCNPJ } from '../utils/formatters';
import api from '@/services/api';

/**
 * Template unificado da Ficha de EPI
 * Este componente é usado tanto para exibição no frontend quanto para geração de PDF
 * IMPORTANTE: Qualquer alteração aqui deve ser refletida no backend
 */
const EPIFormTemplate = ({
  employee,
  unit,
  company,
  deliveries = [],
  employeeEvents = [],
  fichaConfirmation = null,
  isForPDF = false
}) => {
  // Estados para carregar funções e setores para conversão de UUIDs
  const [functions, setFunctions] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [loadingMappings, setLoadingMappings] = useState(true);

  // Carregar funções e setores para conversão de UUIDs
  useEffect(() => {
    const loadMappingData = async () => {
      try {
        setLoadingMappings(true);

        // Carregar todas as funções
        const functionsResponse = await api.get('/functions');
        setFunctions(functionsResponse.data.data || []);

        // Carregar todos os setores
        const sectorsResponse = await api.get('/sectors');
        setSectors(sectorsResponse.data.data || []);

      } catch (error) {
        console.error('Erro ao carregar dados para conversão:', error);
        setFunctions([]);
        setSectors([]);
      } finally {
        setLoadingMappings(false);
      }
    };

    loadMappingData();
  }, []);

  // Função para converter UUID para nome legível
  const convertUUIDToDisplayValue = (eventType, value) => {
    if (!value || value === '-' || value === 'null' || value === null) {
      return '-';
    }

    // Se não é um UUID (não tem formato de UUID), retornar como está
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(value)) {
      return value;
    }

    // Converter baseado no tipo de evento
    switch (eventType) {
      case 'function_change':
        const func = functions.find(f => f.id === value);
        return func ? func.name : `Função ID: ${value}`;

      case 'sector_change':
        const sector = sectors.find(s => s.id === value);
        return sector ? sector.name : `Setor ID: ${value}`;

      default:
        return value;
    }
  };

  // Função para formatar data (CORREÇÃO CRÍTICA: evita problemas de timezone)
  const formatDate = (dateString) => {
    if (!dateString || dateString === '-' || dateString === null || dateString === undefined) {
      return '-';
    }

    try {
      // Se já está no formato DD/MM/YYYY, retorna como está
      if (typeof dateString === 'string' && dateString.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
        return dateString;
      }

      // CORREÇÃO CRÍTICA: Sempre priorizar formato ISO string para evitar problemas de timezone
      if (typeof dateString === 'string') {
        // Formato ISO (YYYY-MM-DD) - conversão direta sem timezone
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
          const [year, month, day] = dateString.split('-');
          return `${day}/${month}/${year}`;
        }

        // Formato ISO com horário (YYYY-MM-DDTHH:mm:ss) - extrair apenas a data
        if (/^\d{4}-\d{2}-\d{2}T/.test(dateString)) {
          const [datePart] = dateString.split('T');
          const [year, month, day] = datePart.split('-');
          return `${day}/${month}/${year}`;
        }
      }

      // Fallback para Date objects (usar com cuidado devido a timezone)
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '-';

      // CORREÇÃO: Usar UTC para evitar conversões de timezone
      const year = date.getUTCFullYear();
      const month = String(date.getUTCMonth() + 1).padStart(2, '0');
      const day = String(date.getUTCDate()).padStart(2, '0');

      return `${day}/${month}/${year}`;
    } catch (error) {
      console.error('Erro ao formatar data:', error);
      return '-';
    }
  };

  // Função para renderizar eventos do colaborador
  const renderEmployeeEventsTable = () => {
    if (!employeeEvents || employeeEvents.length === 0) {
      return (
        <div className="bg-gray-50 p-4 rounded-lg text-center">
          <p className="text-gray-500 text-sm">Nenhum evento registrado.</p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-300 text-xs">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 px-2 py-2 text-left font-semibold">Data</th>
              <th className="border border-gray-300 px-2 py-2 text-left font-semibold">Tipo de Evento</th>
              <th className="border border-gray-300 px-2 py-2 text-left font-semibold">Valor Anterior</th>
              <th className="border border-gray-300 px-2 py-2 text-left font-semibold">Novo Valor</th>
              <th className="border border-gray-300 px-2 py-2 text-left font-semibold">Motivo</th>
              <th className="border border-gray-300 px-2 py-2 text-left font-semibold">Registrado por</th>
            </tr>
          </thead>
          <tbody>
            {employeeEvents.map((event, index) => (
              <tr key={`event-${event.id || index}`} className="hover:bg-gray-50">
                <td className="border border-gray-300 px-2 py-2">
                  {formatDate(event.eventDate)}
                </td>
                <td className="border border-gray-300 px-2 py-2">
                  {event.eventType === 'status_change' ? 'Mudança de Status' :
                   event.eventType === 'sector_change' ? 'Mudança de Setor' :
                   event.eventType === 'function_change' ? 'Mudança de Função' :
                   event.eventType || 'Evento'}
                </td>
                <td className="border border-gray-300 px-2 py-2">
                  {loadingMappings ? 'Carregando...' : convertUUIDToDisplayValue(event.eventType, event.previousValue)}
                </td>
                <td className="border border-gray-300 px-2 py-2">
                  {loadingMappings ? 'Carregando...' : convertUUIDToDisplayValue(event.eventType, event.newValue)}
                </td>
                <td className="border border-gray-300 px-2 py-2">
                  {event.reason || '-'}
                </td>
                <td className="border border-gray-300 px-2 py-2">
                  {event.creator?.name || 'Sistema'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Função para renderizar tabela de EPIs (formato horizontal otimizado)
  const renderDeliveriesTable = () => {
    if (!deliveries || deliveries.length === 0) {
      return (
        <div className="bg-gray-50 p-6 rounded-lg text-center">
          <p className="text-gray-500 text-sm">Nenhum histórico de EPI encontrado.</p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-300 text-xs">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 px-2 py-2 text-left font-semibold">Descrição do EPI</th>
              <th className="border border-gray-300 px-2 py-2 text-center font-semibold">C.A.</th>
              <th className="border border-gray-300 px-2 py-2 text-left font-semibold">Tipo de Proteção</th>
              <th className="border border-gray-300 px-2 py-2 text-center font-semibold">Qtd</th>
              <th className="border border-gray-300 px-2 py-2 text-center font-semibold">Data Entrega</th>
              <th className="border border-gray-300 px-2 py-2 text-center font-semibold">Data Devolução</th>
              <th className="border border-gray-300 px-2 py-2 text-center font-semibold">Próxima Reposição</th>
              <th className="border border-gray-300 px-2 py-2 text-center font-semibold">Confirmação de Recebimento</th>
            </tr>
          </thead>
          <tbody>
            {deliveries.map((delivery, index) => (
              <tr key={`delivery-${delivery.id || index}`} className="hover:bg-gray-50">
                <td className="border border-gray-300 px-2 py-2">
                  {limitDescription(delivery.description) || 'EPI não informado'}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center font-mono">
                  {delivery.equipmentCA || '-'}
                </td>
                <td className="border border-gray-300 px-2 py-2">
                  {delivery.protectionType || 'Não especificado'}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center">
                  {delivery.quantity || '-'}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center">
                  {formatDate(delivery.deliveryDate)}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center">
                  {formatDate(delivery.returnDate)}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center">
                  {formatDate(delivery.nextReplacement)}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center">
                  {delivery.signature && delivery.signature.startsWith('CONF-') ? (
                    <div className="text-center">
                      <span className="text-xs font-mono text-green-700 bg-green-50 px-2 py-1 rounded">
                        {delivery.signature}
                      </span>
                      <div className="text-xs text-gray-500 mt-1">Confirmado Digitalmente</div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <span className="text-xs text-orange-700 bg-orange-50 px-2 py-1 rounded">
                        Aguardando Confirmação
                      </span>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className={`a4-container bg-white w-full ${isForPDF ? '' : 'shadow-lg'}`} 
         style={{ 
           minHeight: isForPDF ? '297mm' : '100vh', 
           width: isForPDF ? '210mm' : '100%',
           padding: '2rem', 
           fontFamily: 'Arial, sans-serif',
           margin: '0 auto',
           maxWidth: isForPDF ? 'none' : '210mm'
         }}>

      {/* CABEÇALHO PRINCIPAL */}
      <div className="text-center mb-6">
        <h1 className="text-xl font-bold mb-2">
          FICHA DE ENTREGA DE E.P.I. - EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL 
        </h1>
        <p className="text-base text-gray-600">
          SETOR SEGURANÇA DO TRABALHO TERMO DE COMPROMISSO DE ENTREGA DE E.P.I.
        </p>
      </div>

      {/* INFORMAÇÕES DA EMPRESA */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-3 text-gray-800 border-b-2 border-gray-300 pb-1">
          INFORMAÇÕES DA EMPRESA
        </h3>
        
        <div className="grid grid-cols-1 gap-2 text-sm">
          <div className="flex">
            <span className="font-semibold text-gray-700 w-20">EMPRESA:</span>
            <span className="text-gray-800">{company?.name || 'Não informado'}</span>
          </div>
          <div className="flex">
            <span className="font-semibold text-gray-700 w-20">CNPJ:</span>
            <span className="text-gray-800">{formatCNPJ(unit?.cnpj || company?.cnpj) || 'Não informado'}</span>
          </div>
          <div className="flex">
            <span className="font-semibold text-gray-700 w-20">UNIDADE:</span>
            <span className="text-gray-800">{unit?.name || 'Unidade Principal'}</span>
          </div>
          {(unit?.address || company?.address) && (
            <div className="flex">
              <span className="font-semibold text-gray-700 w-20">ENDEREÇO:</span>
              <span className="text-gray-800">{unit?.address || company?.address}</span>
            </div>
          )}
        </div>
      </div>

      {/* DADOS DO COLABORADOR */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-3 text-gray-800 border-b-2 border-gray-300 pb-1">
          DADOS DO COLABORADOR
        </h3>
        
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex">
            <span className="font-semibold text-gray-700 w-24">NOME:</span>
            <span className="text-gray-800">{employee?.name || 'Não informado'}</span>
          </div>
          <div className="flex">
            <span className="font-semibold text-gray-700 w-24">MATRÍCULA:</span>
            <span className="text-gray-800">{employee?.matricula || 'Não informado'}</span>
          </div>
          <div className="flex">
            <span className="font-semibold text-gray-700 w-24">CPF:</span>
            <span className="text-gray-800">{employee?.cpf || 'Não informado'}</span>
          </div>
          <div className="flex">
            <span className="font-semibold text-gray-700 w-24">SETOR:</span>
            <span className="text-gray-800">{employee?.setor || 'Não informado'}</span>
          </div>
          <div className="flex">
            <span className="font-semibold text-gray-700 w-24">FUNÇÃO:</span>
            <span className="text-gray-800">{employee?.function?.name || employee?.funcao || 'Não informado'}</span>
          </div>
          <div className="flex">
            <span className="font-semibold text-gray-700 w-24">ADMISSÃO:</span>
            <span className="text-gray-800">{formatDate(employee?.admissao)}</span>
          </div>
          <div className="flex">
            <span className="font-semibold text-gray-700 w-24">STATUS:</span>
            <span className={`text-sm px-2 py-1 rounded ${
              employee?.status === 'ativo' ? 'bg-green-100 text-green-800' :
              employee?.status === 'afastado' ? 'bg-yellow-100 text-yellow-800' :
              employee?.status === 'desligado' ? 'bg-red-100 text-red-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {employee?.status?.toUpperCase() || 'NÃO INFORMADO'}
            </span>
          </div>
        </div>
      </div>

      {/* STATUS DE CONFIRMAÇÃO DA FICHA */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-3 text-gray-800 border-b-2 border-gray-300 pb-1">
          STATUS DE CONFIRMAÇÃO DA FICHA
        </h3>

        <div className="bg-gray-50 p-4 rounded-lg">
          {fichaConfirmation && fichaConfirmation.found ? (
            <div className="space-y-2">
              {fichaConfirmation.confirmation.status === 'confirmed' ? (
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="font-semibold text-green-700">FICHA AUTORIZADA</span>
                </div>
              ) : fichaConfirmation.confirmation.status === 'pending' ? (
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
                  <span className="font-semibold text-yellow-700">FICHA AUTORIZADA: Aguardando confirmação</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="font-semibold text-red-700">FICHA NÃO AUTORIZADA</span>
                </div>
              )}

              {fichaConfirmation.confirmation.confirmationCode && (
                <div className="text-sm text-gray-600">
                  <span className="font-semibold">Código de Confirmação:</span> <span className="text-xs font-mono text-green-700 bg-green-50 px-2 py-1 rounded">{fichaConfirmation.confirmation.confirmationCode}</span>
                </div>
              )}

              {fichaConfirmation.confirmation.confirmedAt && (
                <div className="text-sm text-gray-600">
                  <span className="font-semibold">Confirmado em:</span> {formatDate(fichaConfirmation.confirmation.confirmedAt)}
                </div>
              )}

              {fichaConfirmation.confirmation.status === 'pending' && fichaConfirmation.confirmation.expiresAt && (
                <div className="text-sm text-gray-600">
                  <span className="font-semibold">Expira em:</span> {formatDate(fichaConfirmation.confirmation.expiresAt)}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
              <span className="font-semibold text-yellow-700">FICHA AUTORIZADA: Aguardando confirmação</span>
            </div>
          )}
        </div>
      </div>

      {/* HISTÓRICO DE EVENTOS DO COLABORADOR */}
      {employeeEvents && employeeEvents.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-bold mb-4 text-gray-800 border-b-2 border-gray-300 pb-1">
            HISTÓRICO DE ALTERAÇÕES DO COLABORADOR
          </h3>
          {renderEmployeeEventsTable()}
        </div>
      )}

      {/* HISTÓRICO DE EPIs - TABELA OTIMIZADA */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-4 text-gray-800 border-b-2 border-gray-300 pb-1">
          HISTÓRICO DE EQUIPAMENTOS DE PROTEÇÃO INDIVIDUAL
        </h3>

        {renderDeliveriesTable()}
      </div>

      {/* INFORMAÇÕES DO PROCESSO DIGITAL */}
      <div className="mt-6 bg-blue-50 border border-blue-200 p-4 rounded-lg">
        <h4 className="text-sm font-bold text-blue-800 mb-2">PROCESSO DE CONFIRMAÇÃO DIGITAL</h4>
        <p className="text-xs text-blue-700">
          ✓ Todas as entregas e devoluções são confirmadas digitalmente através de link enviado por e-mail<br/>
          ✓ Cada confirmação gera um código único de rastreabilidade<br/>
          ✓ O sistema registra automaticamente data, hora e IP da confirmação
        </p>
      </div>

      {/* RODAPÉ */}
      <div className="mt-6 text-center">
        <p className="text-xs text-gray-500">
          Documento gerado automaticamente pelo Sistema SSESMT em {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}
        </p>
      </div>
    </div>
  );
};

export default EPIFormTemplate;
