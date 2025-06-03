import { useState, useEffect } from "react";
import { getAllUsers, createUser, updateUser, resetUserPassword } from "../services/user.service";

//components
import Header from "../components/Header";

const MasterDashboard = () => {
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [passwordResetUser, setPasswordResetUser] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [formData, setFormData] = useState({
    empresa: "",
    cnpj: "",
    email: "",
    senha: "",
    status: "ativo",
    accountType: "simple",
    unitLimit: 1,
  });
  const [editFormData, setEditFormData] = useState({
    status: "ativo",
    accountType: "simple",
    unitLimit: 1,
  });
  const [passwordData, setPasswordData] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Fetch companies from API
  const fetchCompanies = async () => {
    try {
      const users = await getAllUsers();
      // Filter only common users (companies)
      const companies = users.filter(user => user.type === 'common');
      setCompanies(companies);
    } catch (error) {
      console.error("Erro ao buscar empresas:", error);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let newFormData = { ...formData, [name]: value };

    // Se mudou para conta simples, forçar limite 1
    if (name === 'accountType' && value === 'simple') {
      newFormData.unitLimit = 1;
    }

    // Se mudou para conta multi e limite é 1, definir padrão 5
    if (name === 'accountType' && value === 'multi' && formData.unitLimit <= 1) {
      newFormData.unitLimit = 5;
    }

    setFormData(newFormData);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const userData = {
        email: formData.email,
        password: formData.senha,
        type: "common",
        status: formData.status,
        companyName: formData.empresa,
        cnpj: formData.cnpj,
        accountType: formData.accountType,
        unitLimit: parseInt(formData.unitLimit),
      };

      await createUser(userData);
      await fetchCompanies();

      setFormData({
        empresa: "",
        cnpj: "",
        email: "",
        senha: "",
        status: "ativo",
        accountType: "simple",
        unitLimit: 1,
      });
      setShowModal(false);
      setSuccessMessage("Empresa criada com sucesso!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (error) {
      console.error("Erro ao criar empresa:", error);
      alert("Erro ao criar empresa. Verifique os dados e tente novamente.");
    }
  };

  // Função para abrir modal de edição
  const handleEdit = (user) => {
    setEditingUser(user);
    setEditFormData({
      status: user.status,
      accountType: user.accountType,
      unitLimit: user.unitLimit,
    });
    setShowEditModal(true);
  };

  // Função para salvar edição
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await updateUser(editingUser.id, editFormData);
      await fetchCompanies();
      setShowEditModal(false);
      setEditingUser(null);
      setSuccessMessage("Usuário atualizado com sucesso!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (error) {
      console.error("Erro ao atualizar usuário:", error);
      setErrorMessage("Erro ao atualizar usuário. Tente novamente.");
      setTimeout(() => setErrorMessage(""), 3000);
    }
  };

  // Função para abrir modal de redefinição de senha
  const handleOpenPasswordReset = (user) => {
    setPasswordResetUser(user);
    setPasswordData({ newPassword: "", confirmPassword: "" });
    setShowPasswordModal(true);
  };

  // Função para redefinir senha
  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setErrorMessage("As senhas não coincidem!");
      setTimeout(() => setErrorMessage(""), 3000);
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setErrorMessage("A senha deve ter pelo menos 6 caracteres!");
      setTimeout(() => setErrorMessage(""), 3000);
      return;
    }

    try {
      await resetUserPassword(passwordResetUser.email, passwordData.newPassword);
      setShowPasswordModal(false);
      setPasswordResetUser(null);
      setPasswordData({ newPassword: "", confirmPassword: "" });
      setSuccessMessage("Senha redefinida com sucesso!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (error) {
      console.error("Erro ao redefinir senha:", error);
      setErrorMessage("Erro ao redefinir senha. Tente novamente.");
      setTimeout(() => setErrorMessage(""), 3000);
    }
  };

  return (
    <div className="max-w-[1366px] h-screen mx-auto">

      {/* header */}
      <Header/>

      <div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-[#E7F8F4] text-[#257738] px-4 py-2 rounded font-semibold mt-10"
        >
          Cadastrar Nova Empresa
        </button>
      </div>

      {successMessage && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mt-4">
          <p>{successMessage}</p>
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mt-4">
          <p>{errorMessage}</p>
        </div>
      )}

      <div>
        {companies.length === 0 ? (
          <div className="text-center my-4">
            <p>Não há empresas cadastradas.</p>
          </div>
        ) : (
          <div className="max-w-[1366px] mt-[20px] rounded-lg border border-gray-200">
            <table className="min-w-full divide-y-[1px] divide-gray-200 bg-white text-sm overflow-x-auto rounded-lg">
              <thead className="ltr:text-left rtl:text-right">
                <tr>
                  <th className="py-4 pl-2 font-medium text-gray-900">Empresa</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">CNPJ</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Email</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Status</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Tipo de Conta</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Unidades</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Colaboradores</th>
                  <th className="py-4 pl-2 font-medium text-gray-900">Ações</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((company) => (
                  <tr key={company.id}>
                    <td className="py-4 pl-2 text-gray-900">
                      {company.Company?.name || company.companyName || company.empresa}
                    </td>
                    <td className="py-4 pl-2 text-gray-900">
                      {company.Company?.cnpj || company.cnpj}
                    </td>
                    <td className="py-4 pl-2 text-gray-900">{company.email}</td>
                    <td className="py-4 pl-2">
                      <span className={`px-2 py-1 rounded text-xs ${
                        company.status === 'ativo'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {company.status}
                      </span>
                    </td>
                    <td className="py-4 pl-2">
                      <span className={`px-2 py-1 rounded text-xs ${
                        company.accountType === 'multi'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {company.accountType === 'multi' ? 'Multi-Unidades' : 'Simples'}
                      </span>
                    </td>
                    <td className="py-4 pl-2 text-gray-900">
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {company.stats?.totalUnits || 0}/{company.unitLimit}
                        </span>
                        <span className="text-xs text-gray-500">
                          {company.stats?.canCreateMoreUnits ? 'Disponível' : 'Limite atingido'}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 pl-2 text-gray-900">
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {company.stats?.totalEmployees || 0}
                        </span>
                        <span className="text-xs text-gray-500">
                          colaboradores
                        </span>
                      </div>
                    </td>
                    <td className="py-4 pl-2">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(company)}
                          className="bg-green-500 text-white px-2 py-1 rounded text-xs hover:bg-green-600"
                          title="Editar usuário"
                        >
                          ✏️ Editar
                        </button>
                        <button
                          onClick={() => handleOpenPasswordReset(company)}
                          className="bg-blue-500 text-white px-2 py-1 rounded text-xs hover:bg-blue-600"
                          title="Redefinir senha"
                        >
                          🔑 Senha
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-gray-700 bg-opacity-75 flex items-center justify-center">
          <div className="bg-white p-8 rounded-lg">
            <form onSubmit={handleSave}>
              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="empresa">
                  Empresa:
                </label>
                <input
                  type="text"
                  id="empresa"
                  name="empresa"
                  value={formData.empresa}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="cnpj">
                  CNPJ:
                </label>
                <input
                  type="text"
                  id="cnpj"
                  name="cnpj"
                  value={formData.cnpj}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="email">
                  Email:
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="senha">
                  Senha:
                </label>
                <input
                  type="password"
                  id="senha"
                  name="senha"
                  value={formData.senha}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="status">
                  Status:
                </label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Bloqueado</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm" htmlFor="accountType">
                  Tipo de Conta:
                </label>
                <select
                  id="accountType"
                  name="accountType"
                  value={formData.accountType}
                  onChange={handleInputChange}
                  className="border p-2 w-full rounded-lg"
                >
                  <option value="simple">Conta Simples (1 unidade)</option>
                  <option value="multi">Conta Multi-Unidades</option>
                </select>
              </div>

              {formData.accountType === 'multi' && (
                <div className="mb-4">
                  <label className="block mb-2 text-sm" htmlFor="unitLimit">
                    Limite de Unidades:
                  </label>
                  <input
                    type="number"
                    id="unitLimit"
                    name="unitLimit"
                    min="2"
                    max="100"
                    value={formData.unitLimit}
                    onChange={handleInputChange}
                    className="border p-2 w-full rounded-lg"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Número máximo de unidades que o usuário pode criar (2-100)
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="bg-gray-200 px-4 py-2 rounded-md mr-2"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-blue-500 text-white px-4 py-2 rounded-md"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Edição */}
      {showEditModal && editingUser && (
        <div className="fixed inset-0 bg-gray-700 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Editar Usuário</h2>
            <form onSubmit={handleSaveEdit}>
              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium">
                  Empresa: {editingUser.Company?.name || editingUser.companyName}
                </label>
                <label className="block mb-2 text-sm text-gray-600">
                  Email: {editingUser.email}
                </label>
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium" htmlFor="editStatus">
                  Status:
                </label>
                <select
                  id="editStatus"
                  name="status"
                  value={editFormData.status}
                  onChange={(e) => setEditFormData({...editFormData, status: e.target.value})}
                  className="border p-2 w-full rounded-lg"
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Bloqueado</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium" htmlFor="editAccountType">
                  Tipo de Conta:
                </label>
                <select
                  id="editAccountType"
                  name="accountType"
                  value={editFormData.accountType}
                  onChange={(e) => {
                    const newAccountType = e.target.value;
                    setEditFormData({
                      ...editFormData,
                      accountType: newAccountType,
                      unitLimit: newAccountType === 'simple' ? 1 : (editFormData.unitLimit < 2 ? 5 : editFormData.unitLimit)
                    });
                  }}
                  className="border p-2 w-full rounded-lg"
                >
                  <option value="simple">Conta Simples (1 unidade)</option>
                  <option value="multi">Conta Multi-Unidades</option>
                </select>
              </div>

              {editFormData.accountType === 'multi' && (
                <div className="mb-4">
                  <label className="block mb-2 text-sm font-medium" htmlFor="editUnitLimit">
                    Limite de Unidades:
                  </label>
                  <input
                    type="number"
                    id="editUnitLimit"
                    name="unitLimit"
                    min="2"
                    max="100"
                    value={editFormData.unitLimit}
                    onChange={(e) => setEditFormData({...editFormData, unitLimit: parseInt(e.target.value)})}
                    className="border p-2 w-full rounded-lg"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Atual: {editingUser.stats?.totalUnits || 0} unidades em uso
                  </p>
                </div>
              )}

              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="bg-gray-200 px-4 py-2 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Redefinição de Senha */}
      {showPasswordModal && passwordResetUser && (
        <div className="fixed inset-0 bg-gray-700 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Redefinir Senha</h2>
            <form onSubmit={handleResetPassword}>
              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium">
                  Usuário: {passwordResetUser.Company?.name || passwordResetUser.companyName}
                </label>
                <label className="block mb-2 text-sm text-gray-600">
                  Email: {passwordResetUser.email}
                </label>
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium" htmlFor="newPassword">
                  Nova Senha:
                </label>
                <input
                  type="password"
                  id="newPassword"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                  className="border p-2 w-full rounded-lg"
                  placeholder="Digite a nova senha"
                  required
                  minLength="6"
                />
              </div>

              <div className="mb-4">
                <label className="block mb-2 text-sm font-medium" htmlFor="confirmPassword">
                  Confirmar Senha:
                </label>
                <input
                  type="password"
                  id="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                  className="border p-2 w-full rounded-lg"
                  placeholder="Confirme a nova senha"
                  required
                  minLength="6"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="bg-gray-200 px-4 py-2 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600"
                >
                  Redefinir Senha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MasterDashboard;
