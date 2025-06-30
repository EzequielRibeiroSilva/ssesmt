import { useState, useEffect } from "react";
import { getAllUsers, createUser, updateUser, resetUserPassword } from "../services/user.service";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Icons
import { Building2, Plus, Edit, Key, Users, AlertCircle, CheckCircle, Shield, Database } from "lucide-react";

// Utils
import { formatCNPJ, unformatCNPJ } from '@/utils/formatters';

// Admin Pages
import SecurityKeysManagement from "./admin/SecurityKeysManagement";
import BackupManagement from "./admin/BackupManagement";
import AdminManagement from "./admin/AdminManagement";

const MasterDashboard = () => {
  // Contexto de autenticação
  const { user } = useAuth();

  // Estado para controlar as abas
  const [activeTab, setActiveTab] = useState("companies");

  // Estados para gerenciamento de empresas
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
    name: "",
    email: "",
    phone: "",
    address: "",
    companyName: "",
    cnpj: "",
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

  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    let newEditFormData = { ...editFormData, [name]: value };

    // Se mudou para conta simples, forçar limite 1
    if (name === 'accountType' && value === 'simple') {
      newEditFormData.unitLimit = 1;
    }

    // Se mudou para conta multi e limite é 1, definir padrão 5
    if (name === 'accountType' && value === 'multi' && editFormData.unitLimit <= 1) {
      newEditFormData.unitLimit = 5;
    }

    setEditFormData(newEditFormData);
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
        cnpj: formData.cnpj.replace(/[^\d]/g, ''), // Remove formatação do CNPJ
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
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      address: user.address || "",
      companyName: user.Company?.name || user.companyName || "",
      cnpj: user.Company?.cnpj || user.cnpj || "",
      status: user.status || "ativo",
      accountType: user.accountType || "simple",
      unitLimit: user.unitLimit || 1,
    });
    setShowEditModal(true);
  };

  // Função para salvar edição
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      const updateData = {
        name: editFormData.name,
        email: editFormData.email,
        phone: editFormData.phone,
        address: editFormData.address,
        status: editFormData.status,
        accountType: editFormData.accountType,
        unitLimit: parseInt(editFormData.unitLimit),
        companyName: editFormData.companyName,
        cnpj: unformatCNPJ(editFormData.cnpj), // Remove formatação do CNPJ
      };

      await updateUser(editingUser.id, updateData);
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
            <Shield className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-2xl font-semibold tracking-tight">
              Painel Master
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Administração completa do sistema SSESMT
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className={`grid w-full ${user?.isSuperAdmin ? 'grid-cols-4' : 'grid-cols-3'}`}>
          <TabsTrigger value="companies" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Empresas
          </TabsTrigger>
          {user?.isSuperAdmin && (
            <TabsTrigger value="admins" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Administradores
            </TabsTrigger>
          )}
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Chaves de Segurança
          </TabsTrigger>
          <TabsTrigger value="backup" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Backup
          </TabsTrigger>
        </TabsList>

        {/* Tab Content - Empresas */}
        <TabsContent value="companies" className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">Gerenciamento de Empresas</h2>
              <p className="text-sm text-muted-foreground">
                Gerencie todas as empresas cadastradas no sistema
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
                  <TableHead>Nome</TableHead>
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
                      {formatCNPJ(company.Company?.cnpj || company.cnpj)}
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
        </TabsContent>

        {/* Tab Content - Gestão de Administradores (apenas Super Admins) */}
        {user?.isSuperAdmin && (
          <TabsContent value="admins">
            <AdminManagement />
          </TabsContent>
        )}

        {/* Tab Content - Chaves de Segurança */}
        <TabsContent value="security">
          <SecurityKeysManagement />
        </TabsContent>

        {/* Tab Content - Backup */}
        <TabsContent value="backup">
          <BackupManagement />
        </TabsContent>
      </Tabs>

      {/* Modal de Criação */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Cadastrar Nova Empresa</DialogTitle>
            <DialogDescription>
              Preencha os dados para criar uma nova empresa no sistema.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="empresa">Empresa *</Label>
              <Input
                id="empresa"
                name="empresa"
                value={formData.empresa}
                onChange={handleInputChange}
                required
                placeholder="Nome da empresa"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cnpj">CNPJ *</Label>
              <Input
                id="cnpj"
                name="cnpj"
                value={formData.cnpj}
                onChange={handleInputChange}
                required
                placeholder="00000000000000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                placeholder="email@empresa.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="senha">Senha *</Label>
              <Input
                id="senha"
                name="senha"
                type="password"
                value={formData.senha}
                onChange={handleInputChange}
                required
                placeholder="Senha de acesso"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="inativo">Bloqueado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="accountType">Tipo de Conta</Label>
              <Select value={formData.accountType} onValueChange={(value) => setFormData({...formData, accountType: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="simple">Conta Simples (1 unidade)</SelectItem>
                  <SelectItem value="multi">Conta Multi-Unidades</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.accountType === 'multi' && (
              <div className="space-y-2">
                <Label htmlFor="unitLimit">Limite de Unidades</Label>
                <Input
                  id="unitLimit"
                  name="unitLimit"
                  type="number"
                  min="2"
                  max="100"
                  value={formData.unitLimit}
                  onChange={handleInputChange}
                  placeholder="Número máximo de unidades"
                />
                <p className="text-xs text-muted-foreground">
                  Número máximo de unidades que o usuário pode criar (2-100)
                </p>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Edição */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Usuário</DialogTitle>
            <DialogDescription>
              Atualize os dados do usuário e configurações da conta.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nome</Label>
                <Input
                  id="edit-name"
                  name="name"
                  value={editFormData.name}
                  onChange={handleEditInputChange}
                  placeholder="Nome do usuário"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-email">Email *</Label>
                <Input
                  id="edit-email"
                  name="email"
                  type="email"
                  value={editFormData.email}
                  onChange={handleEditInputChange}
                  required
                  placeholder="email@empresa.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Telefone</Label>
                <Input
                  id="edit-phone"
                  name="phone"
                  value={editFormData.phone}
                  onChange={handleEditInputChange}
                  placeholder="(11) 99999-9999"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-address">Endereço</Label>
                <Input
                  id="edit-address"
                  name="address"
                  value={editFormData.address}
                  onChange={handleEditInputChange}
                  placeholder="Endereço completo"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-company">Nome da Empresa</Label>
              <Input
                id="edit-company"
                name="companyName"
                value={editFormData.companyName}
                onChange={handleEditInputChange}
                placeholder="Nome da empresa"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-cnpj">CNPJ</Label>
              <Input
                id="edit-cnpj"
                name="cnpj"
                value={editFormData.cnpj}
                onChange={handleEditInputChange}
                placeholder="00000000000000"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select
                  value={editFormData.status}
                  onValueChange={(value) => handleEditInputChange({target: {name: 'status', value}})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Bloqueado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-accountType">Tipo de Conta</Label>
                <Select
                  value={editFormData.accountType}
                  onValueChange={(value) => handleEditInputChange({target: {name: 'accountType', value}})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="simple">Conta Simples</SelectItem>
                    <SelectItem value="multi">Multi-Unidades</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {editFormData.accountType === 'multi' && (
              <div className="space-y-2">
                <Label htmlFor="edit-unitLimit">Limite de Unidades</Label>
                <Input
                  id="edit-unitLimit"
                  name="unitLimit"
                  type="number"
                  min="2"
                  max="100"
                  value={editFormData.unitLimit}
                  onChange={handleEditInputChange}
                  placeholder="Número máximo de unidades"
                />
                <p className="text-xs text-muted-foreground">
                  Número máximo de unidades que o usuário pode criar (2-100)
                </p>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Salvar Alterações
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Redefinição de Senha */}
      <Dialog open={showPasswordModal} onOpenChange={setShowPasswordModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Redefinir Senha</DialogTitle>
            <DialogDescription>
              Defina uma nova senha para o usuário {passwordResetUser?.email}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nova Senha *</Label>
              <Input
                id="newPassword"
                type="password"
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                required
                placeholder="Digite a nova senha"
                minLength={6}
              />
              <p className="text-xs text-muted-foreground">
                A senha deve ter pelo menos 6 caracteres
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Senha *</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                required
                placeholder="Confirme a nova senha"
                minLength={6}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowPasswordModal(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Redefinir Senha
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default MasterDashboard;
