import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useUnit } from '@/context/UnitContext';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useState, useEffect, useCallback } from "react";
import { getPendingAlerts } from "@/services/alert.service";
import {
  Shield,
  Users,
  AlertTriangle,
  UserPlus,
  HardHat,
  Building2,
  LogOut,
  Menu,
  X,
  Settings,
  BarChart3,
  Database,
  Home,
  FileText,
  GraduationCap,
  Mail,
  Bell,
  ChevronRight,
  ChevronDown
} from 'lucide-react';

const Sidebar = ({ open, setOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { selectedUnit, selectUnit, units, isMultiUnit, loading } = useUnit();
  const [hasPendingAlerts, setHasPendingAlerts] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState({
    'Analytics': location.pathname.startsWith('/analytics')
  });

  // Atualizar estado quando a localização mudar
  useEffect(() => {
    setExpandedMenus(prev => ({
      ...prev,
      'Analytics': location.pathname.startsWith('/analytics')
    }));
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleMenu = (menuName) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menuName]: !prev[menuName]
    }));
  };

  const handleUnitChange = (unitId) => {
    const unit = units.find(u => u.id === unitId);
    if (unit) {
      selectUnit(unit);
      // Não redirecionar - permanecer na página atual e apenas atualizar dados
      // O contexto UnitContext já notificará os componentes sobre a mudança
    }
  };

  // Função para verificar pendências de EPIs (próximos do vencimento)
  const checkPendingAlerts = useCallback(async () => {
    try {
      if (!user) {
        setHasPendingAlerts(false);
        return;
      }

      // Para usuários master, não verificamos alertas de unidades específicas
      if (user.type === 'master') {
        setHasPendingAlerts(false);
        return;
      }

      // Buscar alertas pendentes usando o serviço com filtro de unidade
      const unitId = selectedUnit?.id || null;
      const alerts = await getPendingAlerts(unitId);

      if (!alerts || alerts.length === 0) {
        setHasPendingAlerts(false);
        return;
      }

      // Data atual
      const today = new Date();

      // Filtrar alertas que estão próximos do vencimento (7 dias ou menos)
      const urgentAlerts = alerts.filter(alert => {
        if ((alert.status !== 'pendente' && alert.status !== 'pending') || !alert.dueDate) {
          return false;
        }

        const dueDate = new Date(alert.dueDate);
        const diffTime = dueDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        // Considera urgente se vence em 7 dias ou menos (incluindo vencidos)
        return diffDays <= 7;
      });

      // Define o estado com base no resultado da consulta
      const hasPending = urgentAlerts.length > 0;
      setHasPendingAlerts(hasPending);
    } catch (error) {
      console.error("Erro ao verificar pendências de EPIs:", error);
      setHasPendingAlerts(false);
    }
  }, [user, selectedUnit]);

  // useEffect para verificar alertas periodicamente
  useEffect(() => {
    if (user) {
      checkPendingAlerts();

      // Verificar pendências a cada 5 minutos apenas para usuários comuns
      if (user.type === 'common') {
        const interval = setInterval(() => {
          checkPendingAlerts();
        }, 5 * 60 * 1000); // 5 minutos

        // Cleanup do interval quando o componente for desmontado
        return () => clearInterval(interval);
      }
    }
  }, [user, selectedUnit, checkPendingAlerts]);

  // Navegação baseada no tipo de usuário
  const getNavigationSections = () => {
    // Navegação simplificada para auxiliares
    if (user?.type === 'auxiliar') {
      return {
        operational: [
          {
            name: 'Funcionários',
            href: '/employees',
            icon: Users,
            current: location.pathname === '/employees'
          }
        ]
      };
    }

    const operationalItems = [
      {
        name: 'Dashboard',
        href: '/dashboard',
        icon: Home,
        current: location.pathname === '/dashboard'
      },
      {
        name: 'Funcionários',
        href: '/employees',
        icon: Users,
        current: location.pathname === '/employees'
      },
      {
        name: 'Gerenciar Auxiliares',
        href: '/gerenciar-auxiliares',
        icon: UserPlus,
        current: location.pathname === '/gerenciar-auxiliares'
      },
      {
        name: 'Unidades',
        href: '/my-units',
        icon: Building2,
        current: location.pathname === '/my-units'
      },
      {
        name: 'Alertas',
        href: '/alerts',
        icon: AlertTriangle,
        current: location.pathname === '/alerts',
        badge: hasPendingAlerts ? 'Pendente' : null,
        badgeVariant: hasPendingAlerts ? 'destructive' : null
      },

      {
        name: 'EPIs',
        href: '/equipment',
        icon: HardHat,
        current: location.pathname === '/equipment'
      },
      {
        name: 'Setores & Funções',
        href: '/functions',
        icon: Shield,
        current: location.pathname === '/functions'
      },
      {
        name: 'Treinamentos',
        href: '/trainings',
        icon: GraduationCap,
        current: location.pathname === '/trainings' || location.pathname.startsWith('/trainings/')
      },
      {
        name: 'Confirmações Digitais',
        href: '/confirmacoes-digitais',
        icon: Mail,
        current: location.pathname === '/confirmacoes-digitais'
      },
      {
        name: 'Dashboard Notificações',
        href: '/dashboard-notificacoes',
        icon: Bell,
        current: location.pathname === '/dashboard-notificacoes'
      },
      {
        name: 'Analytics',
        href: '/analytics',
        icon: BarChart3,
        current: location.pathname === '/analytics' || location.pathname.startsWith('/analytics/'),
        submenu: [
          {
            name: 'Visão Geral',
            href: '/analytics',
            current: location.pathname === '/analytics'
          },
          {
            name: 'Análise por Setor',
            href: '/analytics/sectors',
            current: location.pathname === '/analytics/sectors'
          },
          {
            name: 'Confirmações Digitais',
            href: '/analytics/confirmations',
            current: location.pathname === '/analytics/confirmations'
          },
          {
            name: 'Análise de Funcionários',
            href: '/analytics/employees',
            current: location.pathname === '/analytics/employees'
          },
          {
            name: 'Tendências e Insights',
            href: '/analytics/trends',
            current: location.pathname === '/analytics/trends'
          },
          {
            name: 'Relatórios',
            href: '/analytics/reports',
            current: location.pathname === '/analytics/reports'
          },
          {
            name: 'Analytics Avançado',
            href: '/analytics/advanced',
            current: location.pathname === '/analytics/advanced'
          }
        ]
      },
      {
        name: 'Auditoria',
        href: '/audit',
        icon: FileText,
        current: location.pathname === '/audit'
      }
    ];

    // Itens administrativos para usuários admin e master
    const administrativeItems = [
      {
        name: 'Configurações Email',
        href: '/configuracoes-email',
        icon: Settings,
        current: location.pathname === '/configuracoes-email'
      }
    ];

    if (user?.type === 'master') {
      return {
        administrative: [
          {
            name: 'Dashboard Master',
            href: '/master-dashboard',
            icon: BarChart3,
            current: location.pathname === '/master-dashboard'
          },
          {
            name: 'Sistema de Backup',
            href: '/backup-management',
            icon: Database,
            current: location.pathname === '/backup-management'
          },
          ...administrativeItems
        ]
        // Usuários master não têm seção operacional
      };
    }

    if (user?.type === 'admin') {
      return {
        administrative: administrativeItems,
        operational: operationalItems
      };
    }

    // Usuários comuns - apenas seção operacional (sem Configurações Email)
    return {
      operational: operationalItems
    };
  };

  const navigationSections = getNavigationSections();

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:h-full">
        <div className="flex flex-col flex-grow border-r border-border pt-5 pb-4 overflow-y-auto" style={{ backgroundColor: '#ECF5EA' }}>
          {/* Logo e Informações da Empresa */}
          <div className="flex-shrink-0 px-4">
            <div className="flex items-center mb-4">
              
              <div className="">
                <h1 className="text-xl font-bold text-[#1F4842]">SSESMT</h1>
                <p className="text-xs text-[#1F4842]">Segurança do Trabalho</p>
              </div>
            </div>

            {/* Informações da Empresa */}
            {user?.Company && (
              <div className="bg-muted/50 rounded-lg p-3 space-y-1">
                <div className="flex items-center">
                  <Building2 className="w-4 h-4 text-muted-foreground mr-2" />
                  <span className="text-sm font-medium text-foreground truncate">
                    {user.Company.name}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  CNPJ: {user.Company.cnpj}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 flex-grow flex flex-col">
            {/* Unit Selector - Mostrar para usuários comuns e auxiliares que têm unidades */}
            {(user?.type === 'common' || user?.type === 'auxiliar') && (
              <div className="px-4 mb-4">
                {loading ? (
                  <div className="flex items-center space-x-2 text-sm">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Carregando unidades...</span>
                  </div>
                ) : units.length === 0 ? (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-yellow-600">⚠️</span>
                      <span className="text-sm text-yellow-700">Nenhuma unidade encontrada</span>
                    </div>
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => navigate('/my-units')}
                      className="text-yellow-700 p-0 h-auto mt-1"
                    >
                      Criar primeira unidade
                    </Button>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground text-[#1F4842] uppercase tracking-wider">
                      Unidade Selecionada
                    </label>
                    <Select value={selectedUnit?.id || ''} onValueChange={handleUnitChange}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Selecione uma unidade">
                          {selectedUnit && (
                            <div className="flex items-center">
                              <Building2 className="w-4 h-4 mr-2" />
                              <span className="truncate">{selectedUnit.name}</span>
                              {selectedUnit.isMainUnit && (
                                <Badge variant="secondary" className="ml-2 text-xs">
                                  Matriz
                                </Badge>
                              )}
                            </div>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <div className="px-2 py-1 text-xs text-muted-foreground border-b">
                          Selecionar Unidade ({units.length}/{user.unitLimit || 1})
                        </div>
                        {units.map((unit) => (
                          <SelectItem key={unit.id} value={unit.id}>
                            <div className="flex items-center justify-between w-full">
                              <div className="flex items-center">
                                <Building2 className="w-4 h-4 mr-2" />
                                <div>
                                  <div className="font-medium">{unit.name}</div>
                                  <div className="text-xs text-muted-foreground">
                                    CNPJ: {unit.cnpj}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-1">
                                {unit.isMainUnit && (
                                  <Badge variant="secondary" className="text-xs">
                                    Matriz
                                  </Badge>
                                )}
                                {selectedUnit?.id === unit.id && (
                                  <span className="text-primary">✓</span>
                                )}
                              </div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            <Separator className="mx-4" />

            {/* Navigation */}
            <nav className="mt-4 flex-1 px-4 space-y-4">
              {/* Administrative Section (Master only) */}
              {navigationSections.administrative && (
                <div className="space-y-1">
                  <div className="px-3 py-2">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Administração
                    </h3>
                  </div>
                  {navigationSections.administrative.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        className={cn(
                          "group flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors",
                          item.current
                            ? ""
                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                        )}
                        style={item.current ? { backgroundColor: '#DCFCE7', color: '#34A149' } : {}}
                      >
                        <div className="flex items-center">
                          <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
                          {item.name}
                        </div>
                        {item.badge && (
                          <Badge
                            variant={item.badgeVariant || "secondary"}
                            className={cn(
                              "ml-2",
                              item.name === 'Alertas' && hasPendingAlerts && "blink-animation"
                            )}
                          >
                            {item.badge}
                          </Badge>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Operational Section - Apenas para usuários comuns */}
              {navigationSections.operational && (
                <div className="space-y-1">
                  {navigationSections.administrative && (
                    <div className="px-3 py-2">
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Operacional
                      </h3>
                    </div>
                  )}
                  {navigationSections.operational.map((item) => {
                    const Icon = item.icon;
                    const isExpanded = expandedMenus[item.name];

                    return (
                      <div key={item.name}>
                        {/* Item principal */}
                        {item.submenu ? (
                          <button
                            onClick={() => toggleMenu(item.name)}
                            className={cn(
                              "w-full group flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors",
                              item.current
                                ? ""
                                : "text-muted-foreground hover:text-foreground hover:bg-muted"
                            )}
                            style={item.current ? { backgroundColor: '#f1f5f9', color: '#1e293b' } : {}}
                          >
                            <div className="flex items-center">
                              <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
                              {item.name}
                            </div>
                            <div className="flex items-center">
                              {item.badge && (
                                <Badge
                                  variant={item.badgeVariant || "secondary"}
                                  className={cn(
                                    "mr-2",
                                    item.name === 'Alertas' && hasPendingAlerts && "blink-animation"
                                  )}
                                >
                                  {item.badge}
                                </Badge>
                              )}
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </div>
                          </button>
                        ) : (
                          <Link
                            to={item.href}
                            className={cn(
                              "group flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors",
                              item.current
                                ? ""
                                : "text-muted-foreground hover:text-foreground hover:bg-muted"
                            )}
                            style={item.current ? { backgroundColor: '#f1f5f9', color: '#1e293b' } : {}}
                          >
                            <div className="flex items-center">
                              <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
                              {item.name}
                            </div>
                            {item.badge && (
                              <Badge
                                variant={item.badgeVariant || "secondary"}
                                className={cn(
                                  "ml-2",
                                  item.name === 'Alertas' && hasPendingAlerts && "blink-animation"
                                )}
                              >
                                {item.badge}
                              </Badge>
                            )}
                          </Link>
                        )}

                        {/* Submenu */}
                        {item.submenu && isExpanded && (
                          <div className="ml-6 mt-1 space-y-1">
                            {item.submenu.map((subItem) => (
                              <Link
                                key={subItem.name}
                                to={subItem.href}
                                className={cn(
                                  "block px-3 py-2 text-sm rounded-md transition-colors",
                                  subItem.current
                                    ? "bg-primary/10 text-primary font-medium"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                                )}
                              >
                                {subItem.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </nav>

            {/* User Info & Settings */}
            <div className="flex-shrink-0 px-4">
              <Separator className="mb-4" />
              <div className="flex items-center justify-between">
                <button
                  onClick={() => navigate('/settings')}
                  className="flex items-center flex-1 hover:bg-muted rounded-lg p-2 transition-colors"
                >
                  <div className="flex-shrink-0">
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt="Avatar"
                        className="w-8 h-8 rounded-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className={`w-8 h-8 bg-muted rounded-full flex items-center justify-center text-sm font-medium ${user?.avatar ? 'hidden' : 'flex'}`}
                    >
                      {user?.name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase()}
                    </div>
                  </div>
                  <div className="ml-3 min-w-0 flex-1 text-left">
                    <p className="text-sm font-medium text-foreground truncate">
                      {user?.name || user?.email}
                    </p>
                    <Badge variant="secondary" className="text-xs">
                      {user?.type === 'master' ? 'Master' :
                       user?.type === 'auxiliar' ? 'Auxiliar' :
                       user?.type === 'admin' ? 'Admin' : 'Técnico'}
                    </Badge>
                  </div>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="text-primary hover:text-primary/80 hover:bg-primary/10 ml-2"
                  title="Sair"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sidebar */}
      <div className={cn(
        "lg:hidden fixed inset-y-0 left-0 z-50 w-64 border-r border-border transform transition-transform duration-300 ease-in-out",
        open ? "translate-x-0" : "-translate-x-full"
      )}
      style={{ backgroundColor: '#ECF5EA' }}>
        <div className="flex flex-col h-full pt-5 pb-4 overflow-y-auto">
          {/* Mobile Header */}
          <div className="flex-shrink-0 px-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <div className="flex items-center justify-center w-8 h-8 bg-primary rounded-lg">
                  <Shield className="w-5 h-5 text-primary-foreground" />
                </div>
                <h1 className="ml-2 text-lg font-bold text-foreground">SSESMT</h1>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Informações da Empresa */}
            {user?.Company && (
              <div className="bg-muted/50 rounded-lg p-3 space-y-1 mb-4">
                <div className="flex items-center">
                  <Building2 className="w-4 h-4 text-muted-foreground mr-2" />
                  <span className="text-sm font-medium text-foreground truncate">
                    {user.Company.name}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  CNPJ: {user.Company.cnpj}
                </div>
              </div>
            )}
          </div>

          {/* Mobile Content - Same as desktop */}
          <div className="mt-5 flex-grow flex flex-col">
            {/* Unit Selector - Mostrar para usuários comuns e auxiliares que têm unidades */}
            {(user?.type === 'common' || user?.type === 'auxiliar') && (
              <div className="px-4 mb-4">
                {loading ? (
                  <div className="flex items-center space-x-2 text-sm">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Carregando unidades...</span>
                  </div>
                ) : units.length === 0 ? (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-yellow-600">⚠️</span>
                      <span className="text-sm text-yellow-700">Nenhuma unidade encontrada</span>
                    </div>
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => {
                        navigate('/my-units');
                        setOpen(false);
                      }}
                      className="text-yellow-700 p-0 h-auto mt-1"
                    >
                      Criar primeira unidade
                    </Button>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Unidade Selecionada
                    </label>
                    <Select value={selectedUnit?.id || ''} onValueChange={handleUnitChange}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Selecione uma unidade">
                          {selectedUnit && (
                            <div className="flex items-center">
                              <Building2 className="w-4 h-4 mr-2" />
                              <span className="truncate">{selectedUnit.name}</span>
                              {selectedUnit.isMainUnit && (
                                <Badge variant="secondary" className="ml-2 text-xs">
                                  Matriz
                                </Badge>
                              )}
                            </div>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <div className="px-2 py-1 text-xs text-muted-foreground border-b">
                          Selecionar Unidade ({units.length}/{user.unitLimit || 1})
                        </div>
                        {units.map((unit) => (
                          <SelectItem key={unit.id} value={unit.id}>
                            <div className="flex items-center justify-between w-full">
                              <div className="flex items-center">
                                <Building2 className="w-4 h-4 mr-2" />
                                <div>
                                  <div className="font-medium">{unit.name}</div>
                                  <div className="text-xs text-muted-foreground">
                                    CNPJ: {unit.cnpj}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-1">
                                {unit.isMainUnit && (
                                  <Badge variant="secondary" className="text-xs">
                                    Matriz
                                  </Badge>
                                )}
                                {selectedUnit?.id === unit.id && (
                                  <span className="text-primary">✓</span>
                                )}
                              </div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            <Separator className="mx-4" />

            {/* Navigation */}
            <nav className="mt-4 flex-1 px-4 space-y-4">
              {/* Administrative Section (Master only) */}
              {navigationSections.administrative && (
                <div className="space-y-1">
                  <div className="px-3 py-2">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Administração
                    </h3>
                  </div>
                  {navigationSections.administrative.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "group flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors",
                          item.current
                            ? ""
                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                        )}
                        style={item.current ? { backgroundColor: '#DCFCE7', color: '#34A149' } : {}}
                      >
                        <div className="flex items-center">
                          <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
                          {item.name}
                        </div>
                        {item.badge && (
                          <Badge
                            variant={item.badgeVariant || "secondary"}
                            className={cn(
                              "ml-2",
                              item.name === 'Alertas' && hasPendingAlerts && "blink-animation"
                            )}
                          >
                            {item.badge}
                          </Badge>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Operational Section - Apenas para usuários comuns */}
              {navigationSections.operational && (
                <div className="space-y-1">
                  {navigationSections.administrative && (
                    <div className="px-3 py-2">
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Operacional
                      </h3>
                    </div>
                  )}
                  {navigationSections.operational.map((item) => {
                    const Icon = item.icon;
                    const isExpanded = expandedMenus[item.name];

                    return (
                      <div key={item.name}>
                        {/* Item principal */}
                        {item.submenu ? (
                          <button
                            onClick={() => toggleMenu(item.name)}
                            className={cn(
                              "w-full group flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors",
                              item.current
                                ? ""
                                : "text-muted-foreground hover:text-foreground hover:bg-muted"
                            )}
                            style={item.current ? { backgroundColor: '#f1f5f9', color: '#1e293b' } : {}}
                          >
                            <div className="flex items-center">
                              <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
                              {item.name}
                            </div>
                            <div className="flex items-center">
                              {item.badge && (
                                <Badge
                                  variant={item.badgeVariant || "secondary"}
                                  className={cn(
                                    "mr-2",
                                    item.name === 'Alertas' && hasPendingAlerts && "blink-animation"
                                  )}
                                >
                                  {item.badge}
                                </Badge>
                              )}
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </div>
                          </button>
                        ) : (
                          <Link
                            to={item.href}
                            onClick={() => setOpen(false)}
                            className={cn(
                              "group flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors",
                              item.current
                                ? ""
                                : "text-muted-foreground hover:text-foreground hover:bg-muted"
                            )}
                            style={item.current ? { backgroundColor: '#f1f5f9', color: '#1e293b' } : {}}
                          >
                            <div className="flex items-center">
                              <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
                              {item.name}
                            </div>
                            {item.badge && (
                              <Badge
                                variant={item.badgeVariant || "secondary"}
                                className={cn(
                                  "ml-2",
                                  item.name === 'Alertas' && hasPendingAlerts && "blink-animation"
                                )}
                              >
                                {item.badge}
                              </Badge>
                            )}
                          </Link>
                        )}

                        {/* Submenu */}
                        {item.submenu && isExpanded && (
                          <div className="ml-6 mt-1 space-y-1">
                            {item.submenu.map((subItem) => (
                              <Link
                                key={subItem.name}
                                to={subItem.href}
                                onClick={() => setOpen(false)}
                                className={cn(
                                  "block px-3 py-2 text-sm rounded-md transition-colors",
                                  subItem.current
                                    ? "bg-primary/10 text-primary font-medium"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                                )}
                              >
                                {subItem.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

            </nav>

            {/* User Info & Settings */}
            <div className="flex-shrink-0 px-4">
              <Separator className="mb-4" />
              <div className="flex items-center justify-between">
                <button
                  onClick={() => {
                    navigate('/settings');
                    setOpen(false);
                  }}
                  className="flex items-center flex-1 hover:bg-muted rounded-lg p-2 transition-colors"
                >
                  <div className="flex-shrink-0">
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt="Avatar"
                        className="w-8 h-8 rounded-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className={`w-8 h-8 bg-muted rounded-full flex items-center justify-center text-sm font-medium ${user?.avatar ? 'hidden' : 'flex'}`}
                    >
                      {user?.name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase()}
                    </div>
                  </div>
                  <div className="ml-3 min-w-0 flex-1 text-left">
                    <p className="text-sm font-medium text-foreground truncate">
                      {user?.name || user?.email}
                    </p>
                    <Badge variant="secondary" className="text-xs">
                      {user?.type === 'master' ? 'Master' :
                       user?.type === 'auxiliar' ? 'Auxiliar' :
                       user?.type === 'admin' ? 'Admin' : 'Técnico'}
                    </Badge>
                  </div>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="text-primary hover:text-primary/80 hover:bg-primary/10 ml-2"
                  title="Sair"
                >
                  <LogOut className="h-4 w-4 " />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu Button */}
      <div className="lg:hidden fixed top-4 left-4 z-40">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          className="bg-background"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>
    </>
  );
};

export default Sidebar;
