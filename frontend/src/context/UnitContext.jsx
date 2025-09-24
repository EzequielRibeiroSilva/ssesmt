import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { getAllUnits } from '../services/unit.service';
import { getMyUnits } from '../services/auxiliarService';
import { useAuth } from './AuthContext';

const UnitContext = createContext();

export const UnitProvider = ({ children }) => {
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Selecionar unidade
  const selectUnit = useCallback((unit) => {
    setSelectedUnit(unit);
    if (unit) {
      localStorage.setItem('selectedUnit', JSON.stringify(unit));
    } else {
      localStorage.removeItem('selectedUnit');
    }
  }, []);

  // Carregar unidades da API
  const loadUnits = useCallback(async () => {
    try {
      setLoading(true);

      // Para auxiliares, carregar apenas unidades permitidas
      let unitsData;
      if (user?.type === 'auxiliar') {
        unitsData = await getMyUnits();
      } else {
        unitsData = await getAllUnits();
      }

      setUnits(unitsData);

      // Verificar se a unidade selecionada no localStorage ainda é válida
      const stored = localStorage.getItem('selectedUnit');
      let validSelectedUnit = null;

      if (stored) {
        try {
          const storedUnit = JSON.parse(stored);
          const unitExists = unitsData.some(unit => unit.id === storedUnit.id);
          if (unitExists) {
            validSelectedUnit = storedUnit;
          } else {
            localStorage.removeItem('selectedUnit');
          }
        } catch {
          localStorage.removeItem('selectedUnit');
        }
      }

      // Se não há unidade válida selecionada, selecionar a primeira ou a principal
      if (!validSelectedUnit && unitsData.length > 0) {
        const mainUnit = unitsData.find(unit => unit.isMainUnit) || unitsData[0];
        selectUnit(mainUnit);
      } else if (validSelectedUnit) {
        setSelectedUnit(validSelectedUnit);
      }
    } catch {
      setUnits([]);
      localStorage.removeItem('selectedUnit');
    } finally {
      setLoading(false);
    }
  }, [user, selectUnit]);

  // Atualizar lista de unidades (após criar/editar/deletar)
  const refreshUnits = useCallback(async () => {
    await loadUnits();
  }, [loadUnits]);

  // Verificar se usuário pode criar mais unidades
  const canCreateMoreUnits = useCallback(() => {
    if (!user) return false;

    const currentCount = units.length;
    const maxUnits = user.unitLimit || 1;

    return currentCount < maxUnits;
  }, [user, units]);

  // Obter informações de limite
  const getUnitLimitInfo = useCallback(() => {
    if (!user) return { current: 0, max: 1, canCreate: false };

    return {
      current: units.length,
      max: user.unitLimit || 1,
      canCreate: canCreateMoreUnits(),
      accountType: user.accountType || 'simple'
    };
  }, [user, units, canCreateMoreUnits]);

  // Recuperar unidade selecionada do localStorage (memoizada)
  const getSelectedUnit = useCallback(() => {
    if (selectedUnit) return selectedUnit;

    try {
      const stored = localStorage.getItem('selectedUnit');
      if (stored) {
        const unit = JSON.parse(stored);
        // Verificar se a unidade pertence ao usuário atual
        const unitBelongsToUser = units.some(userUnit => userUnit.id === unit.id);
        if (unitBelongsToUser) {
          setSelectedUnit(unit);
          return unit;
        } else {
          // Unidade não pertence ao usuário atual, remover do localStorage
          localStorage.removeItem('selectedUnit');
        }
      }
    } catch {
      localStorage.removeItem('selectedUnit');
    }

    return null;
  }, [selectedUnit, units]);

  // Carregar unidades quando o usuário fizer login
  useEffect(() => {
    if (user && (user.type === 'common' || user.type === 'auxiliar')) {
      // CORREÇÃO CRÍTICA: Limpar estado anterior antes de carregar novas unidades
      setUnits([]);
      setSelectedUnit(null);
      localStorage.removeItem('selectedUnit');

      loadUnits();
    } else {
      // Para usuários master, não carregamos unidades mas definimos loading como false
      setLoading(false);
      setUnits([]);
      setSelectedUnit(null);
      // Limpar localStorage quando não há usuário ou é master
      localStorage.removeItem('selectedUnit');
    }
  }, [user, loadUnits]);

  // Memoizar o valor do contexto para evitar re-renders desnecessários
  const value = useMemo(() => ({
    selectedUnit,
    units,
    loading,
    selectUnit,
    refreshUnits,
    canCreateMoreUnits,
    getUnitLimitInfo,
    getSelectedUnit,
    // Informações úteis
    isMultiUnit: user?.accountType === 'multi',
    hasUnits: units.length > 0
  }), [selectedUnit, units, loading, selectUnit, refreshUnits, canCreateMoreUnits, getUnitLimitInfo, getSelectedUnit, user?.accountType]);

  return (
    <UnitContext.Provider value={value}>
      {children}
    </UnitContext.Provider>
  );
};

// Adicionar PropTypes
UnitProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useUnit = () => {
  const context = useContext(UnitContext);
  if (!context) {
    throw new Error('useUnit must be used within a UnitProvider');
  }
  return context;
};
