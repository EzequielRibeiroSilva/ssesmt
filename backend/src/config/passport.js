const passport = require('passport');
const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const { User, Company } = require('../models');

// Validar JWT_SECRET
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('❌ JWT_SECRET não configurado ou muito fraco. Use: openssl rand -base64 64');
  process.exit(1);
}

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

const options = {
  jwtFromRequest: extractJWT,
  secretOrKey: process.env.JWT_SECRET
};

passport.use(
  new JwtStrategy(options, async (payload, done) => {
    try {
      const user = await User.findByPk(payload.id, {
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

      return done(null, user);
    } catch (error) {
      return done(error, false);
    }
  })
);