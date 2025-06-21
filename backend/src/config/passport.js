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

        console.log('🔑 CRÍTICO: TENTANDO VERIFICAR TOKEN COM', keys.length, 'CHAVES DISPONÍVEIS');
        console.log('🔑 Token recebido (primeiros 50 chars):', token.substring(0, 50) + '...');

        let tokenValid = false;
        for (let i = 0; i < keys.length; i++) {
          try {
            console.log(`🔑 CRÍTICO: Tentando chave ${i + 1}/${keys.length}...`);
            console.log(`🔑 Chave ${i + 1} (primeiros 20 chars):`, keys[i].substring(0, 20) + '...');
            decodedPayload = jwt.verify(token, keys[i]);
            console.log(`✅ CRÍTICO: SUCESSO! Token verificado com chave ${i + 1} para usuário:`, decodedPayload.email);
            tokenValid = true;
            break;
          } catch (error) {
            console.log(`❌ CRÍTICO: Falha com chave ${i + 1}:`, error.message);
            continue;
          }
        }

        if (!tokenValid) {
          console.error('🚨 ERRO CRÍTICO: Token inválido com TODAS as chaves disponíveis!');
          console.error('🔑 Token recebido:', token.substring(0, 50) + '...');
          console.error('🔑 Chaves disponíveis:', keys.length);
          return done(null, false);
        }

        // Buscar usuário usando o payload decodificado manualmente
        // CRÍTICO: Incluir Company apenas para usuários não-master
        const includeOptions = decodedPayload.type === 'master' ? [] : [
          {
            model: Company,
            as: 'Company',
            attributes: ['id', 'name', 'cnpj']
          }
        ];

        const user = await User.findByPk(decodedPayload.id, {
          include: includeOptions
        });

        if (!user) {
          return done(null, false);
        }

        if (user.status !== 'ativo') {
          return done(null, false);
        }

        return done(null, user);
      } catch (error) {
        console.error('❌ Erro na autenticação JWT:', error);
        return done(error, false);
      }
    }
  )
);