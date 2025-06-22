import { useState, useEffect } from "react";
import { toast } from "sonner";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import { Plus, Edit, Key, Users, AlertCircle, CheckCircle, Shield, Trash2 } from "lucide-react";

// Services
import { 
  getAllMasterUsers, 
  createMasterUser, 
  updateMasterUser, 
  deactivateMasterUser 
} from "../../services/superAdmin.service";

const AdminManagement = () => {
  // Estados
  const [masterUsers, setMasterUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [passwordResetUser, setPasswordResetUser] = useState(null);
  
  // Form data
  const [createFormData, setCreateFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
    companyName: "",
    cnpj: "",
    accountType: "multi",
    unitLimit: 50
  });

  const [editFormData, setEditFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    status: "ativo",
    accountType: "multi",
    unitLimit: 50,
    companyName: "",
    cnpj: ""
  });

  const [passwordData, setPasswordData] = useState({
    newPassword: "",
    confirmPassword: ""
  });

  // Buscar usuários MASTER
  const fetchMasterUsers = async () => {
    try {
      setLoading(true);
      const users = await getAllMasterUsers();
      setMasterUsers(users);
    } catch (error) {
      console.error("Erro ao buscar usuários MASTER:", error);
      toast.error("Erro ao carregar usuários administradores");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMasterUsers();
  }, []);

  // Criar novo usuário MASTER
  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await createMasterUser(createFormData);
      await fetchMasterUsers();
      setShowCreateModal(false);
      setCreateFormData({
        name: "",
        email: "",
        password: "",
        phone: "",
        address: "",
        companyName: "",
        cnpj: "",
        accountType: "multi",
        unitLimit: 50
      });
      toast.success("Usuário MASTER criado com sucesso!");
    } catch (error) {
      console.error("Erro ao criar usuário MASTER:", error);
      toast.error("Erro ao criar usuário MASTER");
    }
  };

  // Editar usuário MASTER
  const handleEditUser = (user) => {
    setEditingUser(user);
    setEditFormData({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      address: user.address || "",
      status: user.status || "ativo",
      accountType: user.accountType || "multi",
      unitLimit: user.unitLimit || 50,
      companyName: user.Company?.name || "",
      cnpj: user.Company?.cnpj || ""
    });
    setShowEditModal(true);
  };

  // Salvar edição
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await updateMasterUser(editingUser.id, editFormData);
      await fetchMasterUsers();
      setShowEditModal(false);
      setEditingUser(null);
      toast.success("Usuário MASTER atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar usuário MASTER:", error);
      toast.error("Erro ao atualizar usuário MASTER");
    }
  };

  // Redefinir senha
  const handleOpenPasswordReset = (user) => {
    setPasswordResetUser(user);
    setPasswordData({ newPassword: "", confirmPassword: "" });
    setShowPasswordModal(true);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("As senhas não coincidem!");
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres!");
      return;
    }

    try {
      await updateMasterUser(passwordResetUser.id, { 
        password: passwordData.newPassword 
      });
      setShowPasswordModal(false);
      setPasswordResetUser(null);
      setPasswordData({ newPassword: "", confirmPassword: "" });
      toast.success("Senha redefinida com sucesso!");
    } catch (error) {
      console.error("Erro ao redefinir senha:", error);
      toast.error("Erro ao redefinir senha");
    }
  };

  // Desativar usuário
  const handleDeactivateUser = async (user) => {
    if (user.isSuperAdmin) {
      toast.error("Super Admins não podem ser desativados!");
      return;
    }

    try {
      await deactivateMasterUser(user.id);
      await fetchMasterUsers();
      toast.success("Usuário MASTER desativado com sucesso!");
    } catch (error) {
      console.error("Erro ao desativar usuário MASTER:", error);
      toast.error("Erro ao desativar usuário MASTER");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold">Gestão de Administradores</h2>
            <p className="text-sm text-muted-foreground">
              Carregando usuários administradores...
            </p>
          </div>
        </div>
        <Card>
          <CardContent className="p-8">
            <div className="text-center">
              <Users className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-muted-foreground">Carregando...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">Gestão de Administradores</h2>
          <p className="text-sm text-muted-foreground">
            Gerencie todos os usuários administradores do sistema
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)} className="flex items-center space-x-2">
          <Plus className="h-4 w-4" />
          <span>Criar Novo Admin</span>
        </Button>
      </div>

      {/* Tabela de Usuários MASTER */}
      <Card>
        <CardContent className="p-0">
          {masterUsers.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-muted-foreground">Não há usuários administradores cadastrados.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Limite Unidades</TableHead>
                  <TableHead className="w-[150px]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {masterUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">
                      {user.name || "Não informado"}
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      {user.Company?.name || "Não informado"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.status === 'ativo' ? 'default' : 'destructive'}>
                        {user.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.isSuperAdmin ? 'secondary' : 'outline'}>
                        {user.isSuperAdmin ? 'Super Admin' : 'Master'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {user.unitLimit || 'Ilimitado'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditUser(user)}
                          title="Editar usuário"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenPasswordReset(user)}
                          title="Redefinir senha"
                        >
                          <Key className="h-4 w-4" />
                        </Button>
                        {!user.isSuperAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeactivateUser(user)}
                            title="Desativar usuário"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Modal de Criação */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Criar Novo Usuário MASTER</DialogTitle>
            <DialogDescription>
              Preencha os dados para criar um novo usuário administrador.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateUser} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome *</Label>
                <Input
                  id="name"
                  value={createFormData.name}
                  onChange={(e) => setCreateFormData({...createFormData, name: e.target.value})}
                  required
                  placeholder="Nome completo"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={createFormData.email}
                  onChange={(e) => setCreateFormData({...createFormData, email: e.target.value})}
                  required
                  placeholder="email@exemplo.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Senha *</Label>
              <Input
                id="password"
                type="password"
                value={createFormData.password}
                onChange={(e) => setCreateFormData({...createFormData, password: e.target.value})}
                required
                placeholder="Senha de acesso"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Telefone</Label>
                <Input
                  id="phone"
                  value={createFormData.phone}
                  onChange={(e) => setCreateFormData({...createFormData, phone: e.target.value})}
                  placeholder="(11) 99999-9999"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unitLimit">Limite de Unidades</Label>
                <Input
                  id="unitLimit"
                  type="number"
                  min="1"
                  max="999"
                  value={createFormData.unitLimit}
                  onChange={(e) => setCreateFormData({...createFormData, unitLimit: parseInt(e.target.value)})}
                  placeholder="50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="companyName">Nome da Empresa</Label>
              <Input
                id="companyName"
                value={createFormData.companyName}
                onChange={(e) => setCreateFormData({...createFormData, companyName: e.target.value})}
                placeholder="Nome da empresa"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Criar Usuário
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Edição */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Usuário MASTER</DialogTitle>
            <DialogDescription>
              Atualize os dados do usuário administrador.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="editName">Nome</Label>
                <Input
                  id="editName"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({...editFormData, name: e.target.value})}
                  placeholder="Nome completo"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editEmail">Email</Label>
                <Input
                  id="editEmail"
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({...editFormData, email: e.target.value})}
                  placeholder="email@exemplo.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="editStatus">Status</Label>
                <Select value={editFormData.status} onValueChange={(value) => setEditFormData({...editFormData, status: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="editUnitLimit">Limite de Unidades</Label>
                <Input
                  id="editUnitLimit"
                  type="number"
                  min="1"
                  max="999"
                  value={editFormData.unitLimit}
                  onChange={(e) => setEditFormData({...editFormData, unitLimit: parseInt(e.target.value)})}
                />
              </div>
            </div>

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
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Redefinir Senha</DialogTitle>
            <DialogDescription>
              Digite a nova senha para {passwordResetUser?.email}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nova Senha</Label>
              <Input
                id="newPassword"
                type="password"
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                required
                placeholder="Nova senha"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Senha</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                required
                placeholder="Confirme a nova senha"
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

export default AdminManagement;
