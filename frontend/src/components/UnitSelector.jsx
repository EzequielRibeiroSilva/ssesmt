import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUnit } from '../context/UnitContext';
import { useAuth } from '../context/AuthContext';
import { formatCNPJ } from '../utils/formatters';

const UnitSelector = () => {
  const { user } = useAuth();
  const { selectedUnit, units, selectUnit, loading, isMultiUnit } = useUnit();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();







  // Fechar dropdown quando clicar fora
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Não mostrar para usuários master
  if (!user || user.type === 'master') {
    return null;
  }

  // Se ainda está carregando, mostrar indicador
  if (loading) {
    return (
      <div className="flex items-center space-x-2 text-sm">
        <span className="text-gray-500">🏢</span>
        <span className="text-gray-500">Carregando...</span>
      </div>
    );
  }

  // Se não há unidades, mostrar link para criar
  if (units.length === 0) {
    return (
      <button
        onClick={() => navigate('/my-units')}
        className="flex items-center space-x-2 px-3 py-2 text-sm bg-yellow-50 border border-yellow-300 rounded-md hover:bg-yellow-100 transition-colors"
        title="Criar primeira unidade"
      >
        <span className="text-yellow-600">⚠️</span>
        <span className="text-yellow-700">Criar Unidade</span>
      </button>
    );
  }

  // SEMPRE mostrar dropdown se há unidades (mesmo que seja apenas 1)
  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
      >
        <span className="text-gray-500">🏢</span>
        <span className="text-gray-700 max-w-32 truncate">
          {selectedUnit?.name || 'Selecionar Unidade'}
        </span>
        {selectedUnit?.isMainUnit && (
          <span className="text-xs bg-green-100 text-green-800 px-1 rounded">
            Matriz
          </span>
        )}
        <span className={`text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}>
          ▼
        </span>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-300 rounded-md shadow-lg z-50">
          <div className="py-1 max-h-60 overflow-y-auto">
            {/* Header do dropdown */}
            <div className="px-3 py-2 text-xs font-medium text-gray-500 bg-gray-50 border-b">
              Selecionar Unidade ({units.length}/{user.unitLimit})
            </div>

            {/* Lista de unidades */}
            {units.map((unit) => (
              <button
                key={unit.id}
                onClick={() => {
                  selectUnit(unit);
                  setIsOpen(false);
                  // Não redirecionar - manter usuário na página atual
                }}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center justify-between ${
                  selectedUnit?.id === unit.id ? 'bg-green-50 text-green-700' : 'text-gray-700'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span>🏢</span>
                  <div>
                    <div className="font-medium">{unit.name}</div>
                    <div className="text-xs text-gray-500">
                      CNPJ: {formatCNPJ(unit.cnpj)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  {unit.isMainUnit && (
                    <span className="text-xs bg-green-100 text-green-800 px-1 rounded">
                      Matriz
                    </span>
                  )}
                  {selectedUnit?.id === unit.id && (
                    <span className="text-green-600">✓</span>
                  )}
                </div>
              </button>
            ))}

            {/* Botão para criar nova unidade */}
            {units.length < user.unitLimit && (
              <>
                <div className="border-t border-gray-200 my-1"></div>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/my-units');
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-green-600 hover:bg-green-50 flex items-center space-x-2"
                >
                  <span>➕</span>
                  <span>Criar Nova Unidade</span>
                </button>
              </>
            )}

            {/* Indicador de limite atingido */}
            {units.length >= user.unitLimit && (
              <>
                <div className="border-t border-gray-200 my-1"></div>
                <div className="px-3 py-2 text-xs text-gray-500 bg-gray-50">
                  Limite de {user.unitLimit} unidades atingido
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UnitSelector;
