// Mock authentication service for development
const MOCK_USERS = [
  {
    id: 1,
    email: 'admin@ssesmt.com',
    password: '123456',
    name: 'Administrador',
    type: 'master',
    company: {
      id: 1,
      name: 'SSESMT Corp',
      cnpj: '12.345.678/0001-90'
    }
  },
  {
    id: 2,
    email: 'user@ssesmt.com',
    password: '123456',
    name: 'Usuário Comum',
    type: 'common',
    company: {
      id: 1,
      name: 'SSESMT Corp',
      cnpj: '12.345.678/0001-90'
    }
  }
];

// Simula delay de rede
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const mockLogin = async (email, password) => {
  await delay(1000); // Simula 1 segundo de delay

  const user = MOCK_USERS.find(u => u.email === email && u.password === password);
  
  if (!user) {
    throw new Error('Email ou senha inválidos');
  }

  // Remove password from response
  const { password: _, ...userWithoutPassword } = user;

  // Generate mock tokens
  const accessToken = `mock_token_${Date.now()}`;
  const refreshToken = `mock_refresh_${Date.now()}`;

  return {
    success: true,
    user: userWithoutPassword,
    accessToken,
    refreshToken,
    message: 'Login realizado com sucesso'
  };
};

export const mockLogout = async () => {
  await delay(500);
  return { success: true };
};

export const mockGetCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  
  try {
    return JSON.parse(userStr);
  } catch (error) {
    return null;
  }
};

export const mockIsAuthenticated = () => {
  return !!localStorage.getItem('token');
};
