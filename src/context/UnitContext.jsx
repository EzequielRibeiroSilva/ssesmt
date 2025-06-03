import { createContext, useContext, useState, useEffect } from 'react';
import { getAllUnits } from '../services/unit.service';
import { useAuth } from './AuthContext';

const UnitContext = createContext();

export const UnitProvider = ({ children }) => {
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Carregar unidades quando o usuário fizer login
  useEffect(() => {
    if (user && user.type === 'common') {
      loadUnits();
    } else {
      setLoading(false);
    }
  }, [user]);

  // Carregar unidades da API
  const loadUnits = async () => {
    try {
      setLoading(true);
      const unitsData = await getAllUnits();
      setUnits(unitsData);

      // Se não há unidade selecionada, selecionar a primeira (ou matriz)
      if (!selectedUnit && unitsData.length > 0) {
        const mainUnit = unitsData.find(unit => unit.isMainUnit) || unitsData[0];
        selectUnit(mainUnit);
      }
    } catch (error) {
      console.error('Erro ao carregar unidades:', error);
      setUnits([]);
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

  // Recuperar unidade selecionada do localStorage
  const getSelectedUnit = () => {
    if (selectedUnit) return selectedUnit;
    
    const stored = localStorage.getItem('selectedUnit');
    if (stored) {
      try {
        const unit = JSON.parse(stored);
        setSelectedUnit(unit);
        return unit;
      } catch (error) {
        console.error('Erro ao recuperar unidade do localStorage:', error);
        localStorage.removeItem('selectedUnit');
      }
    }
    
    return null;
  };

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

  const value = {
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
  };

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
