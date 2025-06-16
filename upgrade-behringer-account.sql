-- 🔧 SCRIPT DE UPGRADE DA CONTA BEHRINGER
-- Permite múltiplas unidades para o usuário behringer@example.com

-- Verificar estado atual
SELECT 
    u.email,
    u."accountType",
    u."unitLimit",
    c.name as company_name,
    COUNT(un.id) as current_units
FROM "Users" u
LEFT JOIN "Companies" c ON u.id = c."UserId"
LEFT JOIN "Units" un ON c.id = un."CompanyId"
WHERE u.email = 'behringer@example.com'
GROUP BY u.id, u.email, u."accountType", u."unitLimit", c.name;

-- Fazer upgrade da conta para multi-unidade
UPDATE "Users" 
SET 
    "accountType" = 'multi',
    "unitLimit" = 5,
    "updatedAt" = NOW()
WHERE email = 'behringer@example.com';

-- Verificar resultado
SELECT 
    u.email,
    u."accountType",
    u."unitLimit",
    c.name as company_name,
    COUNT(un.id) as current_units
FROM "Users" u
LEFT JOIN "Companies" c ON u.id = c."UserId"
LEFT JOIN "Units" un ON c.id = un."CompanyId"
WHERE u.email = 'behringer@example.com'
GROUP BY u.id, u.email, u."accountType", u."unitLimit", c.name;

-- Inserir log de auditoria
INSERT INTO "AuditLogs" (
    "userId",
    "action",
    "resourceType",
    "resourceId",
    "resourceName",
    "description",
    "newValues",
    "createdAt",
    "updatedAt"
) VALUES (
    'bb96c193-bdcf-4f7c-aac2-6dd34497b540',
    'USER_UPDATE',
    'USER',
    'bb96c193-bdcf-4f7c-aac2-6dd34497b540',
    'behringer@example.com',
    'Conta atualizada para multi-unidade (limite: 5)',
    '{"accountType": "multi", "unitLimit": 5}',
    NOW(),
    NOW()
);
