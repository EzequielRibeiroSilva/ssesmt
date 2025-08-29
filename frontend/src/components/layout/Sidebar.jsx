import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useUnit } from '@/context/UnitContext';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useState, useEffect, useCallback } from "react";
import { getPendingAlerts, getPendingPGRAlerts } from "@/services/alert.service";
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
  ChevronDown,
  ClipboardList
} from 'lucide-react';

const Sidebar = ({ open, setOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { selectedUnit, selectUnit, units, isMultiUnit, loading } = useUnit();
  const [hasPendingAlerts, setHasPendingAlerts] = useState(false);
  const [hasPendingPGRAlerts, setHasPendingPGRAlerts] = useState(false);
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

  // Função para verificar pendências de EPIs e PGRs (próximos do vencimento)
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
      // 🆕 Agora inclui tanto EPIs quanto PGRs
      const unitId = selectedUnit?.id || null;
      const alerts = await getPendingAlerts(unitId, 'all'); // 'all' inclui EPI + PGR

      if (!alerts || alerts.length === 0) {
        setHasPendingAlerts(false);
        return;
      }

      // Data atual
      const today = new Date();

      // Filtrar alertas que estão próximos do vencimento (7 dias ou menos)
      const urgentAlerts = alerts.filter(alert => {
        // 🔧 Lógica atualizada para suportar diferentes tipos de alerta
        if (!alert.dueDate) {
          return false;
        }

        // Para alertas de EPI (formato original)
        if (alert.type !== 'pgr' && (alert.status !== 'pendente' && alert.status !== 'pending')) {
          return false;
        }

        // Para alertas de PGR (novo formato)
        if (alert.type === 'pgr' && alert.status !== 'pending') {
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

      // 🔍 Log para debug
      console.log('🔍 [SIDEBAR] Verificação de alertas:', {
        totalAlerts: alerts.length,
        urgentAlerts: urgentAlerts.length,
        hasPending,
        alertTypes: alerts.map(a => a.type || 'epi')
      });

    } catch (error) {
      console.error("Erro ao verificar pendências de EPIs e PGRs:", error);
      setHasPendingAlerts(false);
    }
  }, [user, selectedUnit]);

  // 🆕 Função específica para verificar alertas de PGR (para Programas SST)
  const checkPendingPGRAlerts = useCallback(async () => {
    try {
      if (!user) {
        setHasPendingPGRAlerts(false);
        return;
      }

      // Para usuários master, não verificamos alertas de unidades específicas
      if (user.type === 'master') {
        setHasPendingPGRAlerts(false);
        return;
      }

      // Buscar apenas alertas de PGR
      const unitId = selectedUnit?.id || null;
      const pgrAlerts = await getPendingPGRAlerts(unitId);

      if (!pgrAlerts || pgrAlerts.length === 0) {
        setHasPendingPGRAlerts(false);
        return;
      }

      // Data atual
      const today = new Date();

      // Filtrar alertas de PGR que estão próximos do vencimento (7 dias ou menos)
      const urgentPGRAlerts = pgrAlerts.filter(alert => {
        if (!alert.dueDate || alert.status !== 'pending') {
          return false;
        }

        const dueDate = new Date(alert.dueDate);
        const diffTime = dueDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        // Considera urgente se vence em 7 dias ou menos (incluindo vencidos)
        return diffDays <= 7;
      });

      // Define o estado com base no resultado da consulta
      const hasPendingPGR = urgentPGRAlerts.length > 0;
      setHasPendingPGRAlerts(hasPendingPGR);

      // 🔍 Log para debug
      console.log('🔍 [SIDEBAR PGR] Verificação de alertas de PGR:', {
        totalPGRAlerts: pgrAlerts.length,
        urgentPGRAlerts: urgentPGRAlerts.length,
        hasPendingPGR,
        unitId
      });

    } catch (error) {
      console.error("Erro ao verificar pendências de PGRs:", error);
      setHasPendingPGRAlerts(false);
    }
  }, [user, selectedUnit]);

  // useEffect para verificar alertas periodicamente
  useEffect(() => {
    if (user) {
      checkPendingAlerts();
      checkPendingPGRAlerts(); // 🆕 Verificar também alertas específicos de PGR

      // Verificar pendências de EPIs e PGRs a cada 5 minutos apenas para usuários comuns
      if (user.type === 'common') {
        const interval = setInterval(() => {
          checkPendingAlerts();
          checkPendingPGRAlerts(); // 🆕 Verificar também alertas específicos de PGR
        }, 5 * 60 * 1000); // 5 minutos

        // Cleanup do interval quando o componente for desmontado
        return () => clearInterval(interval);
      }
    }
  }, [user, selectedUnit, checkPendingAlerts, checkPendingPGRAlerts]);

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
        name: 'Programas SST',
        href: '/programas-sst',
        icon: ClipboardList,
        current: location.pathname === '/programas-sst',
        badge: hasPendingPGRAlerts ? 'Pendente' : null,
        badgeVariant: hasPendingPGRAlerts ? 'destructive' : null
      },
      {
        name: 'Confirmações Digitais',
        href: '/confirmacoes-digitais',
        icon: Mail,
        current: location.pathname === '/confirmacoes-digitais'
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
        name: 'Dashboard Notificações',
        href: '/dashboard-notificacoes',
        icon: Bell,
        current: location.pathname === '/dashboard-notificacoes'
      },
      {
        name: 'Configurações WhatsApp',
        href: '/configuracoes-whatsapp',
        icon: Settings,
        current: location.pathname === '/configuracoes-whatsapp'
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
    <div>
      {/* Desktop Sidebar - Design ShadCN UI */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:h-full">
        <div className="flex flex-col h-full border-r bg-sidebar">
          {/* Header da Empresa - Fixo - Estilo ShadCN */}
          <div className="flex-shrink-0 px-4 pt-4 pb-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors">
                  <div className="flex items-center min-w-0">
                    <div className="flex items-center justify-center w-8 h-8 bg-sidebar-primary rounded-md mr-3 flex-shrink-0">
                      <Shield className="w-4 h-4 text-sidebar-primary-foreground" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-sidebar-foreground truncate">
                        {user?.Company?.name || 'SSESMT'}
                      </div>
                      <div className="text-xs text-sidebar-foreground/60 truncate">
                        {user?.Company ? 'Enterprise' : 'Segurança do Trabalho'}
                      </div>
                    </div>
                  </div>
                  
                </button>
              </DropdownMenuTrigger>
              
            </DropdownMenu>
          </div>
          <div className="text-xs font-medium text-sidebar-foreground/60 ml-4 mb-2 px-2">
                      Unidade/Filial
                    </div>
          {/* Área Scrollável - Unit Selector + Navigation */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Unit Selector - Fixo no topo da área scrollável */}
            {(user?.type === 'common' || user?.type === 'auxiliar') && (
              <div className="flex-shrink-0 px-4 pb-4">
                {loading ? (
                  <div className="flex items-center space-x-2 text-sm text-sidebar-foreground/60 px-2">
                    <Building2 className="w-4 h-4" />
                    <span>Carregando unidades...</span>
                  </div>
                ) : units.length === 0 ? (
                  <div className="bg-sidebar-accent/50 border border-sidebar-border rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-sidebar-foreground/80">⚠️</span>
                      <span className="text-sm text-sidebar-foreground/80">Nenhuma unidade encontrada</span>
                    </div>
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => navigate('/my-units')}
                      className="text-sidebar-foreground/80 p-0 h-auto mt-1"
                    >
                      Criar primeira unidade
                    </Button>
                  </div>
                ) : (
                  <div>
                    
                    <Select value={selectedUnit?.id || ''} onValueChange={handleUnitChange}>
                      <SelectTrigger className="bg-sidebar border-sidebar-border hover:bg-sidebar-accent/50 transition-colors">
                        <SelectValue placeholder="Selecione uma unidade">
                          {selectedUnit && (
                            <div className="flex items-center">
                              <Building2 className="w-4 h-4 mr-2 text-sidebar-foreground/60" />
                              <span className="truncate text-sidebar-foreground">{selectedUnit.name}</span>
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

            {/* Navigation - Área Scrollável */}
            <div className="flex-1 overflow-y-auto">
              <nav className="px-4 space-y-1 pb-4">
              {/* Administrative Section (Master only) */}
              {navigationSections.administrative && (
                <div className="space-y-1">
                  <div className="px-2 py-1.5">
                    <h3 className="text-xs font-medium text-sidebar-foreground/60 uppercase tracking-wider">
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
                          "group flex items-center justify-between px-2 py-2 text-sm font-medium rounded-md transition-all duration-200",
                          item.current
                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                            : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                        )}
                      >
                        <div className="flex items-center">
                          <Icon className="mr-3 h-4 w-4 flex-shrink-0" />
                          {item.name}
                        </div>
                        {item.badge && (
                          <Badge
                            variant={item.badgeVariant || "secondary"}
                            className={cn(
                              "ml-2 text-xs",
                              item.name === 'Alertas' && hasPendingAlerts && "blink-animation",
                              item.name === 'Programas SST' && hasPendingPGRAlerts && "blink-animation"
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

              {/* Operational Section - Estilo ShadCN */}
              {navigationSections.operational && (
                <div className="space-y-1">
                  {navigationSections.administrative && (
                    <div className="px-2 py-1.5 mt-4">
                      <h3 className="text-xs font-medium text-sidebar-foreground/60 uppercase tracking-wider">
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
                              "w-full group flex items-center justify-between px-2 py-2 text-sm font-medium rounded-md transition-all duration-200",
                              item.current
                                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                            )}
                          >
                            <div className="flex items-center">
                              <Icon className="mr-3 h-4 w-4 flex-shrink-0" />
                              {item.name}
                            </div>
                            <div className="flex items-center">
                              {item.badge && (
                                <Badge
                                  variant={item.badgeVariant || "secondary"}
                                  className={cn(
                                    "mr-2 text-xs",
                                    item.name === 'Alertas' && hasPendingAlerts && "blink-animation",
                                    item.name === 'Programas SST' && hasPendingPGRAlerts && "blink-animation"
                                  )}
                                >
                                  {item.badge}
                                </Badge>
                              )}
                              {isExpanded ? (
                                <ChevronDown className="h-3 w-3" />
                              ) : (
                                <ChevronRight className="h-3 w-3" />
                              )}
                            </div>
                          </button>
                        ) : (
                          <Link
                            to={item.href}
                            className={cn(
                              "group flex items-center justify-between px-2 py-2 text-sm font-medium rounded-md transition-all duration-200",
                              item.current
                                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                            )}
                          >
                            <div className="flex items-center">
                              <Icon className="mr-3 h-4 w-4 flex-shrink-0" />
                              {item.name}
                            </div>
                            {item.badge && (
                              <Badge
                                variant={item.badgeVariant || "secondary"}
                                className={cn(
                                  "ml-2 text-xs",
                                  item.name === 'Alertas' && hasPendingAlerts && "blink-animation",
                                  item.name === 'Programas SST' && hasPendingPGRAlerts && "blink-animation"
                                )}
                              >
                                {item.badge}
                              </Badge>
                            )}
                          </Link>
                        )}

                        {/* Submenu */}
                        {item.submenu && isExpanded && (
                          <div className="ml-5 mt-1 space-y-1">
                            {item.submenu.map((subItem) => (
                              <Link
                                key={subItem.name}
                                to={subItem.href}
                                className={cn(
                                  "block px-2 py-1.5 text-sm rounded-md transition-all duration-200",
                                  subItem.current
                                    ? "bg-sidebar-accent/80 text-sidebar-accent-foreground font-medium"
                                    : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/30"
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
            </div>
          </div>

          {/* User Profile - Footer Fixo - Estilo ShadCN */}
          <div className="flex-shrink-0 px-4 pb-4">
            <div className="border-t border-sidebar-border pt-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center justify-between w-full p-2 rounded-md hover:bg-sidebar-accent/50 transition-colors">
                    <div className="flex items-center min-w-0">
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
                          className={`w-8 h-8 bg-sidebar-primary/10 text-sidebar-primary rounded-full flex items-center justify-center text-xs font-semibold ${user?.avatar ? 'hidden' : 'flex'}`}
                        >
                          {user?.name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase()}
                        </div>
                      </div>
                      <div className="ml-3 min-w-0 flex-1 text-left">
                        <p className="text-sm font-medium text-sidebar-foreground truncate">
                          {user?.name || user?.email?.split('@')[0]}
                        </p>
                        <p className="text-xs text-sidebar-foreground/60 truncate">
                          {user?.email}
                        </p>
                      </div>
                    </div>
                    <ChevronDown className="w-4 h-4 text-sidebar-foreground/60 flex-shrink-0" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="start" side="right">
                  <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/settings')}>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Configurações</span>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sair</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sidebar - Design ShadCN UI */}
      <div className={cn(
        "lg:hidden fixed inset-y-0 left-0 z-50 w-64 border-r border-sidebar-border bg-sidebar transform transition-transform duration-300 ease-in-out",
        open ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          {/* Mobile Header - Fixo */}
          <div className="flex-shrink-0 px-4 pt-4 pb-4">
            <div className="flex items-center justify-between mb-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center justify-between p-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors">
                    <div className="flex items-center min-w-0">
                      <div className="flex items-center justify-center w-8 h-8 bg-sidebar-primary rounded-md mr-3 flex-shrink-0">
                        <Shield className="w-4 h-4 text-sidebar-primary-foreground" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-sidebar-foreground truncate">
                          {user?.Company?.name || 'SSESMT'}
                        </div>
                        <div className="text-xs text-sidebar-foreground/60 truncate">
                          {user?.Company ? 'Enterprise' : 'Segurança do Trabalho'}
                        </div>
                      </div>
                    </div>
                  
                  </button>
                </DropdownMenuTrigger>
                
              </DropdownMenu>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setOpen(false)}
                className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Mobile Content - Área Scrollável */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Unit Selector - Fixo no topo da área scrollável */}
            {(user?.type === 'common' || user?.type === 'auxiliar') && (
              <div className="flex-shrink-0 px-4 pb-4">
                {loading ? (
                  <div className="flex items-center space-x-2 text-sm text-sidebar-foreground/60 px-2">
                    <Building2 className="w-4 h-4" />
                    <span>Carregando unidades...</span>
                  </div>
                ) : units.length === 0 ? (
                  <div className="bg-sidebar-accent/50 border border-sidebar-border rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-sidebar-foreground/80">⚠️</span>
                      <span className="text-sm text-sidebar-foreground/80">Nenhuma unidade encontrada</span>
                    </div>
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => {
                        navigate('/my-units');
                        setOpen(false);
                      }}
                      className="text-sidebar-foreground/80 p-0 h-auto mt-1"
                    >
                      Criar primeira unidade
                    </Button>
                  </div>
                ) : (
                  <div>
                    <div className="text-xs font-medium text-sidebar-foreground/60 mb-2 px-2">
                      Unidade/Filial
                    </div>
                    <Select value={selectedUnit?.id || ''} onValueChange={handleUnitChange}>
                      <SelectTrigger className="bg-sidebar border-sidebar-border hover:bg-sidebar-accent/50 transition-colors">
                        <SelectValue placeholder="Selecione uma unidade">
                          {selectedUnit && (
                            <div className="flex items-center">
                              <Building2 className="w-4 h-4 mr-2 text-sidebar-foreground/60" />
                              <span className="truncate text-sidebar-foreground">{selectedUnit.name}</span>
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

            {/* Navigation - Área Scrollável */}
            <div className="flex-1 overflow-y-auto">
              <nav className="px-4 space-y-1 pb-4">
              {/* Administrative Section (Master only) - Estilo ShadCN */}
              {navigationSections.administrative && (
                <div className="space-y-1">
                  <div className="px-2 py-1.5">
                    <h3 className="text-xs font-medium text-sidebar-foreground/60 uppercase tracking-wider">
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
                          "group flex items-center justify-between px-2 py-2 text-sm font-medium rounded-md transition-all duration-200",
                          item.current
                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                            : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                        )}
                      >
                        <div className="flex items-center">
                          <Icon className="mr-3 h-4 w-4 flex-shrink-0" />
                          {item.name}
                        </div>
                        {item.badge && (
                          <Badge
                            variant={item.badgeVariant || "secondary"}
                            className={cn(
                              "ml-2 text-xs",
                              item.name === 'Alertas' && hasPendingAlerts && "blink-animation",
                              item.name === 'Programas SST' && hasPendingPGRAlerts && "blink-animation"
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

              {/* Operational Section - Estilo ShadCN */}
              {navigationSections.operational && (
                <div className="space-y-1">
                  {navigationSections.administrative && (
                    <div className="px-2 py-1.5 mt-4">
                      <h3 className="text-xs font-medium text-sidebar-foreground/60 uppercase tracking-wider">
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
                              "w-full group flex items-center justify-between px-2 py-2 text-sm font-medium rounded-md transition-all duration-200",
                              item.current
                                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                            )}
                          >
                            <div className="flex items-center">
                              <Icon className="mr-3 h-4 w-4 flex-shrink-0" />
                              {item.name}
                            </div>
                            <div className="flex items-center">
                              {item.badge && (
                                <Badge
                                  variant={item.badgeVariant || "secondary"}
                                  className={cn(
                                    "mr-2 text-xs",
                                    item.name === 'Alertas' && hasPendingAlerts && "blink-animation",
                                    item.name === 'Programas SST' && hasPendingPGRAlerts && "blink-animation"
                                  )}
                                >
                                  {item.badge}
                                </Badge>
                              )}
                              {isExpanded ? (
                                <ChevronDown className="h-3 w-3" />
                              ) : (
                                <ChevronRight className="h-3 w-3" />
                              )}
                            </div>
                          </button>
                        ) : (
                          <Link
                            to={item.href}
                            onClick={() => setOpen(false)}
                            className={cn(
                              "group flex items-center justify-between px-2 py-2 text-sm font-medium rounded-md transition-all duration-200",
                              item.current
                                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                            )}
                          >
                            <div className="flex items-center">
                              <Icon className="mr-3 h-4 w-4 flex-shrink-0" />
                              {item.name}
                            </div>
                            {item.badge && (
                              <Badge
                                variant={item.badgeVariant || "secondary"}
                                className={cn(
                                  "ml-2 text-xs",
                                  item.name === 'Alertas' && hasPendingAlerts && "blink-animation",
                                  item.name === 'Programas SST' && hasPendingPGRAlerts && "blink-animation"
                                )}
                              >
                                {item.badge}
                              </Badge>
                            )}
                          </Link>
                        )}

                        {/* Submenu */}
                        {item.submenu && isExpanded && (
                          <div className="ml-5 mt-1 space-y-1">
                            {item.submenu.map((subItem) => (
                              <Link
                                key={subItem.name}
                                to={subItem.href}
                                onClick={() => setOpen(false)}
                                className={cn(
                                  "block px-2 py-1.5 text-sm rounded-md transition-all duration-200",
                                  subItem.current
                                    ? "bg-sidebar-accent/80 text-sidebar-accent-foreground font-medium"
                                    : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/30"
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
            </div>
          </div>

          {/* User Profile Mobile - Footer Fixo - Estilo ShadCN */}
          <div className="flex-shrink-0 px-4 pb-4">
            <div className="border-t border-sidebar-border pt-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center justify-between w-full p-2 rounded-md hover:bg-sidebar-accent/50 transition-colors">
                    <div className="flex items-center min-w-0">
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
                          className={`w-8 h-8 bg-sidebar-primary/10 text-sidebar-primary rounded-full flex items-center justify-center text-xs font-semibold ${user?.avatar ? 'hidden' : 'flex'}`}
                        >
                          {user?.name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase()}
                        </div>
                      </div>
                      <div className="ml-3 min-w-0 flex-1 text-left">
                        <p className="text-sm font-medium text-sidebar-foreground truncate">
                          {user?.name || user?.email?.split('@')[0]}
                        </p>
                        <p className="text-xs text-sidebar-foreground/60 truncate">
                          {user?.email}
                        </p>
                      </div>
                    </div>
                    <ChevronDown className="w-4 h-4 text-sidebar-foreground/60 flex-shrink-0" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="start" side="right">
                  <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => { navigate('/settings'); setOpen(false); }}>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Configurações</span>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sair</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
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
    </div>
  );
};

export default Sidebar;
