import { useState, useEffect } from "react";
import { getAllUsers, createUser, updateUser, resetUserPassword } from "../services/user.service";
import { toast } from "sonner";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import { Building2, Plus, Edit, Key, Users, AlertCircle, CheckCircle } from "lucide-react";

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
      toast.error("Erro ao criar empresa. Verifique os dados e tente novamente.");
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Building2 className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-2xl font-semibold tracking-tight">
              Painel Master
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Gerencie todas as empresas do sistema
          </p>
        </div>

        <Button onClick={() => setShowModal(true)} className="flex items-center space-x-2">
          <Plus className="h-4 w-4" />
          <span>Cadastrar Nova Empresa</span>
        </Button>
      </div>

      {/* Alerts */}
      {successMessage && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      )}

      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      {/* Tabela de Empresas */}
      <Card>
        <CardContent className="p-0">
          {companies.length === 0 ? (
            <div className="text-center py-8">
              <Building2 className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-muted-foreground">Não há empresas cadastradas.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Empresa</TableHead>
                  <TableHead>CNPJ</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tipo de Conta</TableHead>
                  <TableHead>Unidades</TableHead>
                  <TableHead>Colaboradores</TableHead>
                  <TableHead className="w-[150px]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companies.map((company) => (
                  <TableRow key={company.id}>
                    <TableCell className="font-medium">
                      {company.Company?.name || company.companyName || company.empresa}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {company.Company?.cnpj || company.cnpj}
                    </TableCell>
                    <TableCell>{company.email}</TableCell>
                    <TableCell>
                      <Badge variant={company.status === 'ativo' ? 'default' : 'destructive'}>
                        {company.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={company.accountType === 'multi' ? 'secondary' : 'outline'}>
                        {company.accountType === 'multi' ? 'Multi-Unidades' : 'Simples'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium">
                          {company.stats?.totalUnits || 0}/{company.unitLimit}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {company.stats?.canCreateMoreUnits ? 'Disponível' : 'Limite atingido'}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium">
                          {company.stats?.totalEmployees || 0}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          colaboradores
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(company)}
                          title="Editar usuário"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenPasswordReset(company)}
                          title="Redefinir senha"
                        >
                          <Key className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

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
