import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { getAllUnits } from '../services/unit.service';
import { getMyUnits } from '../services/auxiliarService';
import { useAuth } from './AuthContext';

const UnitContext = createContext();

export const UnitProvider = ({ children }) => {
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Carregar unidades quando o usuário fizer login
  useEffect(() => {
    if (user && (user.type === 'common' || user.type === 'auxiliar')) {
      // CORREÇÃO CRÍTICA: Limpar estado anterior antes de carregar novas unidades
      setUnits([]);
      setSelectedUnit(null);
      localStorage.removeItem('selectedUnit');

      console.log('🔄 Carregando unidades para usuário:', {
        userId: user.id,
        userEmail: user.email,
        userType: user.type,
        timestamp: new Date().toISOString()
      });

      loadUnits();
    } else {
      // Para usuários master, não carregamos unidades mas definimos loading como false
      setLoading(false);
      setUnits([]);
      setSelectedUnit(null);
      // Limpar localStorage quando não há usuário ou é master
      localStorage.removeItem('selectedUnit');
    }
  }, [user]);

  // Carregar unidades da API
  const loadUnits = async () => {
    try {
      setLoading(true);

      // Para auxiliares, carregar apenas unidades permitidas
      let unitsData;
      if (user?.type === 'auxiliar') {
        unitsData = await getMyUnits();
      } else {
        unitsData = await getAllUnits();
      }

      console.log('✅ Unidades carregadas:', {
        count: unitsData.length,
        units: unitsData.map(u => ({ id: u.id, name: u.name, isMainUnit: u.isMainUnit })),
        userType: user?.type,
        timestamp: new Date().toISOString()
      });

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
            console.log('✅ Unidade do localStorage ainda válida:', storedUnit.name);
          } else {
            // Unidade não existe mais ou não pertence ao usuário, limpar localStorage
            console.log('⚠️ Unidade do localStorage não é mais válida, limpando...');
            localStorage.removeItem('selectedUnit');
          }
        } catch (error) {
          console.log('❌ Erro ao parsear unidade do localStorage, limpando...');
          localStorage.removeItem('selectedUnit');
        }
      }

      // Se não há unidade selecionada válida, selecionar a primeira (ou matriz)
      if (!validSelectedUnit && unitsData.length > 0) {
        const mainUnit = unitsData.find(unit => unit.isMainUnit) || unitsData[0];
        console.log('🎯 Selecionando unidade padrão:', mainUnit.name);
        selectUnit(mainUnit);
      } else if (validSelectedUnit) {
        console.log('🎯 Mantendo unidade selecionada:', validSelectedUnit.name);
        setSelectedUnit(validSelectedUnit);
      }
    } catch (error) {
      console.error('❌ Erro ao carregar unidades:', error);
      setUnits([]);
      localStorage.removeItem('selectedUnit');
    } finally {
      setLoading(false);
    }
  };

  // Selecionar unidade
  const selectUnit = (unit) => {
    setSelectedUnit(unit);
    if (unit) {
      localStorage.setItem('selectedUnit', JSON.stringify(unit));
    } else {
      localStorage.removeItem('selectedUnit');
    }
  };

  // Recuperar unidade selecionada do localStorage (memoizada)
  const getSelectedUnit = useCallback(() => {
    if (selectedUnit) return selectedUnit;

    const stored = localStorage.getItem('selectedUnit');
    if (stored && user) {
      try {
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
      } catch (error) {
        console.error('Erro ao recuperar unidade do localStorage:', error);
        localStorage.removeItem('selectedUnit');
      }
    }

    return null;
  }, [selectedUnit, user, units]);

  // Atualizar lista de unidades (após criar/editar/deletar)
  const refreshUnits = async () => {
    await loadUnits();
  };

  // Verificar se usuário pode criar mais unidades
  const canCreateMoreUnits = () => {
    if (!user) return false;
    
    const currentCount = units.length;
    const maxUnits = user.unitLimit || 1;
    
    return currentCount < maxUnits;
  };

  // Obter informações de limite
  const getUnitLimitInfo = () => {
    if (!user) return { current: 0, max: 1, canCreate: false };
    
    return {
      current: units.length,
      max: user.unitLimit || 1,
      canCreate: canCreateMoreUnits(),
      accountType: user.accountType || 'simple'
    };
  };

  // Memoizar o valor do contexto para evitar re-renders desnecessários
  const value = useMemo(() => ({
    selectedUnit: getSelectedUnit(),
    units,
    loading,
    selectUnit,
    refreshUnits,
    canCreateMoreUnits,
    getUnitLimitInfo,
    // Informações úteis
    isMultiUnit: user?.accountType === 'multi',
    hasUnits: units.length > 0
  }), [getSelectedUnit, units, loading, selectUnit, refreshUnits, canCreateMoreUnits, getUnitLimitInfo, user?.accountType]);

  return (
    <UnitContext.Provider value={value}>
      {children}
    </UnitContext.Provider>
  );
};

export const useUnit = () => {
  const context = useContext(UnitContext);
  if (!context) {
    throw new Error('useUnit must be used within a UnitProvider');
  }
  return context;
};
