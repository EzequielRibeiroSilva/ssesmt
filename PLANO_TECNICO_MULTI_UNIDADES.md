# 🚀 PLANO TÉCNICO DETALHADO - SISTEMA MULTI-UNIDADES

## 📊 FASE 1: MODELO DE DADOS

### 1.1 Nova Entidade: Unit (Unidade/Filial)

```javascript
// backend/src/models/unit.model.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Unit = sequelize.define('Unit', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nome da unidade (ex: Loja Centro, Filial Norte)'
    },
    cnpj: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      comment: 'CNPJ específico da unidade'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço completo da unidade'
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Telefone da unidade'
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Email da unidade'
    },
    status: {
      type: DataTypes.ENUM('ativo', 'inativo'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    isMainUnit: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Indica se é a unidade principal (matriz)'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['cnpj']
      },
      {
        fields: ['CompanyId', 'status']
      }
    ]
  });

  return Unit;
};
```

### 1.2 Relacionamentos Atualizados

```javascript
// backend/src/models/index.js - NOVOS RELACIONAMENTOS

// Company → Units (1:N)
Company.hasMany(Unit, { foreignKey: 'CompanyId', as: 'units' });
Unit.belongsTo(Company, { foreignKey: 'CompanyId', as: 'company' });

// Unit → Employees (1:N) - SUBSTITUINDO Company → Employees
Unit.hasMany(Employee, { foreignKey: 'UnitId', as: 'employees' });
Employee.belongsTo(Unit, { foreignKey: 'UnitId', as: 'unit' });

// Manter relacionamento Company → Employees para compatibilidade
// (será removido após migração)
Company.hasMany(Employee, { foreignKey: 'CompanyId', as: 'directEmployees' });
Employee.belongsTo(Company, { foreignKey: 'CompanyId', as: 'company' });
```

### 1.3 Migração do Banco de Dados

```sql
-- Migration: 001_create_units_table.sql
CREATE TABLE "Units" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" VARCHAR(255) NOT NULL,
  "cnpj" VARCHAR(14) NOT NULL UNIQUE,
  "address" TEXT,
  "phone" VARCHAR(20),
  "email" VARCHAR(255),
  "status" VARCHAR(10) NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
  "isMainUnit" BOOLEAN NOT NULL DEFAULT false,
  "CompanyId" UUID NOT NULL REFERENCES "Companies"("id") ON DELETE CASCADE,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Migration: 002_add_unit_to_employees.sql
ALTER TABLE "Employees" ADD COLUMN "UnitId" UUID REFERENCES "Units"("id");

-- Migration: 003_create_main_units_for_existing_companies.sql
-- Script para criar unidade principal para empresas existentes
INSERT INTO "Units" ("name", "cnpj", "status", "isMainUnit", "CompanyId", "createdAt", "updatedAt")
SELECT 
  CONCAT(c."name", ' - Matriz') as "name",
  c."cnpj",
  'ativo' as "status",
  true as "isMainUnit",
  c."id" as "CompanyId",
  NOW() as "createdAt",
  NOW() as "updatedAt"
FROM "Companies" c;

-- Migration: 004_migrate_employees_to_main_units.sql
-- Migrar colaboradores existentes para a unidade principal
UPDATE "Employees" 
SET "UnitId" = (
  SELECT u."id" 
  FROM "Units" u 
  WHERE u."CompanyId" = "Employees"."CompanyId" 
  AND u."isMainUnit" = true
);
```

## 📱 FASE 2: BACKEND - API

### 2.1 Controller de Unidades

```javascript
// backend/src/controllers/unit.controller.js
const { Unit, Company, Employee } = require('../models');

// Listar unidades da empresa do usuário
exports.getAllUnits = async (req, res, next) => {
  try {
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    const units = await Unit.findAll({
      where: { CompanyId: company.id },
      include: [
        {
          model: Employee,
          as: 'employees',
          attributes: ['id', 'name', 'status']
        }
      ],
      order: [['isMainUnit', 'DESC'], ['name', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      count: units.length,
      data: units
    });
  } catch (error) {
    next(error);
  }
};

// Criar nova unidade
exports.createUnit = async (req, res, next) => {
  try {
    const { name, cnpj, address, phone, email, isMainUnit } = req.body;

    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Verificar se CNPJ já existe
    const existingUnit = await Unit.findOne({ where: { cnpj } });
    if (existingUnit) {
      return res.status(400).json({
        success: false,
        message: 'Unit with this CNPJ already exists'
      });
    }

    // Se for unidade principal, desmarcar outras
    if (isMainUnit) {
      await Unit.update(
        { isMainUnit: false },
        { where: { CompanyId: company.id } }
      );
    }

    const newUnit = await Unit.create({
      name,
      cnpj,
      address,
      phone,
      email,
      isMainUnit: isMainUnit || false,
      CompanyId: company.id
    });

    return res.status(201).json({
      success: true,
      data: newUnit
    });
  } catch (error) {
    next(error);
  }
};
```

### 2.2 Rotas de Unidades

```javascript
// backend/src/routes/unit.routes.js
const express = require('express');
const { body } = require('express-validator');
const unitController = require('../controllers/unit.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Listar unidades da empresa
router.get('/', authenticate, unitController.getAllUnits);

// Criar nova unidade
router.post(
  '/',
  authenticate,
  [
    body('name').notEmpty().withMessage('Unit name is required'),
    body('cnpj').notEmpty().withMessage('CNPJ is required'),
    body('cnpj').isLength({ min: 14, max: 14 }).withMessage('CNPJ must have 14 digits')
  ],
  validate,
  unitController.createUnit
);

// Atualizar unidade
router.put('/:id', authenticate, unitController.updateUnit);

// Deletar unidade
router.delete('/:id', authenticate, unitController.deleteUnit);

module.exports = router;
```

## 🎨 FASE 3: FRONTEND - INTERFACE

### 3.1 Seletor de Unidade no Header

```jsx
// src/components/UnitSelector.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAllUnits } from '../services/unit.service';

const UnitSelector = ({ selectedUnit, onUnitChange }) => {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const unitsData = await getAllUnits();
        setUnits(unitsData);
        
        // Selecionar unidade principal por padrão
        if (!selectedUnit && unitsData.length > 0) {
          const mainUnit = unitsData.find(unit => unit.isMainUnit) || unitsData[0];
          onUnitChange(mainUnit);
        }
      } catch (error) {
        console.error('Erro ao buscar unidades:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.type === 'common') {
      fetchUnits();
    }
  }, [user, selectedUnit, onUnitChange]);

  if (user?.type !== 'common' || loading) return null;

  return (
    <div className="flex items-center space-x-2">
      <span className="text-sm text-gray-600">Unidade:</span>
      <select
        value={selectedUnit?.id || ''}
        onChange={(e) => {
          const unit = units.find(u => u.id === e.target.value);
          onUnitChange(unit);
        }}
        className="text-sm border rounded px-2 py-1"
      >
        {units.map(unit => (
          <option key={unit.id} value={unit.id}>
            {unit.name} {unit.isMainUnit && '(Matriz)'}
          </option>
        ))}
      </select>
    </div>
  );
};

export default UnitSelector;
```

### 3.2 Context para Unidade Selecionada

```jsx
// src/context/UnitContext.jsx
import { createContext, useContext, useState } from 'react';

const UnitContext = createContext();

export const UnitProvider = ({ children }) => {
  const [selectedUnit, setSelectedUnit] = useState(null);

  const selectUnit = (unit) => {
    setSelectedUnit(unit);
    localStorage.setItem('selectedUnit', JSON.stringify(unit));
  };

  const getSelectedUnit = () => {
    if (selectedUnit) return selectedUnit;
    
    const stored = localStorage.getItem('selectedUnit');
    if (stored) {
      const unit = JSON.parse(stored);
      setSelectedUnit(unit);
      return unit;
    }
    
    return null;
  };

  return (
    <UnitContext.Provider value={{
      selectedUnit: getSelectedUnit(),
      selectUnit
    }}>
      {children}
    </UnitContext.Provider>
  );
};

export const useUnit = () => useContext(UnitContext);
```

## 🔄 FASE 4: MIGRAÇÃO E COMPATIBILIDADE

### 4.1 Estratégia de Migração

1. **Criar tabela Units**
2. **Criar unidade principal para cada empresa existente**
3. **Migrar colaboradores para unidades principais**
4. **Atualizar controllers para usar unidades**
5. **Manter compatibilidade com sistema atual**

### 4.2 Cronograma de Implementação

**Semana 1:**
- ✅ Criar modelo Unit
- ✅ Implementar migrations
- ✅ Criar controllers e rotas

**Semana 2:**
- ✅ Implementar frontend (seletor de unidade)
- ✅ Atualizar páginas existentes
- ✅ Testes de integração

**Semana 3:**
- ✅ Migração de dados existentes
- ✅ Testes com cliente piloto
- ✅ Documentação

## 💰 MODELO DE PRECIFICAÇÃO SUGERIDO

- **Unidade Principal:** Incluída no plano base
- **Unidades Adicionais:** R$ 50/mês por unidade
- **Colaboradores:** Ilimitados por unidade

## 🎯 PRÓXIMOS PASSOS

1. **Validar requisitos** com você
2. **Implementar modelo de dados**
3. **Criar interface básica**
4. **Testar com dados reais**
5. **Refinar baseado em feedback**

---

**Quer começar pela implementação do modelo de dados?** 🚀
