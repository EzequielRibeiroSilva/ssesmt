import api from './api';

const sectorService = {
  // Listar todos os setores
  getAllSectors: async () => {
    try {
      const response = await api.get('/sectors');
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar setores:', error);
      throw error;
    }
  },

  // Obter setor por ID
  getSectorById: async (id) => {
    try {
      const response = await api.get(`/sectors/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar setor:', error);
      throw error;
    }
  },

  // Criar novo setor
  createSector: async (sectorData) => {
    try {
      const response = await api.post('/sectors', sectorData);
      return response.data;
    } catch (error) {
      console.error('Erro ao criar setor:', error);
      throw error;
    }
  },

  // Atualizar setor
  updateSector: async (id, sectorData) => {
    try {
      const response = await api.put(`/sectors/${id}`, sectorData);
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar setor:', error);
      throw error;
    }
  },

  // Excluir setor
  deleteSector: async (id) => {
    try {
      const response = await api.delete(`/sectors/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao excluir setor:', error);
      throw error;
    }
  }
};

export default sectorService;
