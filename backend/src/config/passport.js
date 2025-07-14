const passport = require('passport');
const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const jwt = require('jsonwebtoken');
const { User, Company } = require('../models');

// Validar JWT_SECRET
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('❌ JWT_SECRET não configurado ou muito fraco. Use: openssl rand -base64 64');
  process.exit(1);
}

// Função para verificar token com múltiplas chaves (transição suave)
const verifyTokenWithMultipleKeys = (token) => {
  const keys = [
    process.env.JWT_SECRET,
    process.env.JWT_SECRET_PREVIOUS
  ].filter(Boolean); // Remove valores undefined/null

  for (const key of keys) {
    try {
      const decoded = jwt.verify(token, key);
      return decoded;
    } catch (error) {
      // Continua tentando com a próxima chave
      continue;
    }
  }

  // Se chegou aqui, nenhuma chave funcionou
  throw new Error('Token inválido com todas as chaves disponíveis');
};

// Função para extrair JWT de múltiplas fontes (cookie ou header)
const extractJWT = (req) => {
  let token = null;

  // Primeiro, tentar extrair do cookie (mais seguro)
  if (req && req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  // Se não encontrar no cookie, tentar no header (compatibilidade)
  if (!token) {
    token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
  }

  return token;
};

// Estratégia customizada SIMPLIFICADA para suportar múltiplas chaves JWT
passport.use(
  'jwt',
  new JwtStrategy(
    {
      jwtFromRequest: extractJWT,
      secretOrKey: process.env.JWT_SECRET, // Chave principal (será ignorada)
      passReqToCallback: true
    },
    async (req, payload, done) => {
      try {
        // CRÍTICO: Extrair e verificar token manualmente com múltiplas chaves
        const token = extractJWT(req);

        if (!token) {
          return done(null, false);
        }

        // CRÍTICO: Verificação manual com múltiplas chaves (FORÇADA)
        let decodedPayload;
        const keys = [
          process.env.JWT_SECRET,
          process.env.JWT_SECRET_PREVIOUS
        ].filter(Boolean);

        // Logs de debug removidos para produção

        let tokenValid = false;
        for (let i = 0; i < keys.length; i++) {
          try {
            // Logs de debug removidos para produção
            decodedPayload = jwt.verify(token, keys[i]);
            tokenValid = true;
            break;
          } catch (error) {
            // Log de debug removido para produção
            continue;
          }
        }

        if (!tokenValid) {
          // Logs de erro de debug removidos para produção
          return done(null, false);
        }

        // Buscar usuário usando o payload decodificado manualmente
        // CORREÇÃO: Sempre incluir Company para ter acesso ao companyId
        const user = await User.findByPk(decodedPayload.id, {
          include: [
            {
              model: Company,
              as: 'Company',
              attributes: ['id', 'name', 'cnpj']
            }
          ]
        });

        if (!user) {
          return done(null, false);
        }

        if (user.status !== 'ativo') {
          return done(null, false);
        }

        // CORREÇÃO CRÍTICA: Adicionar companyId diretamente ao objeto user
        const userWithCompanyId = {
          ...user.toJSON(),
          companyId: user.Company?.id || decodedPayload.companyId || null,
          unitId: decodedPayload.unitId || null
        };

        console.log('🔍 Usuário autenticado:', {
          id: userWithCompanyId.id,
          email: userWithCompanyId.email,
          type: userWithCompanyId.type,
          companyId: userWithCompanyId.companyId,
          unitId: userWithCompanyId.unitId
        });

        return done(null, userWithCompanyId);
      } catch (error) {
        console.error('❌ Erro na autenticação JWT:', error);
        return done(error, false);
      }
    }
  )
);