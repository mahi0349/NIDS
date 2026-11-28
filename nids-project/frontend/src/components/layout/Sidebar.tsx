import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  LayoutDashboard,
  Activity,
  Crosshair,
  BrainCircuit,
  Database,
  BellRing,
  FileBarChart2,
  Radio,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

interface NavGroup {
  title: string;
  items: {
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navGroups: NavGroup[] = [
    {
      title: 'SOC Operations',
      items: [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/alerts', label: 'Security Alerts', icon: BellRing },
        { to: '/traffic', label: 'Network Traffic', icon: Activity },
        { to: '/monitoring', label: 'Live Monitoring', icon: Radio },
      ],
    },
    {
      title: 'Detection & ML',
      items: [
        { to: '/detection', label: 'Intrusion Detection', icon: Crosshair },
        { to: '/models', label: 'ML Models', icon: BrainCircuit },
        { to: '/datasets', label: 'Datasets', icon: Database },
      ],
    },
    {
      title: 'Governance',
      items: [
        { to: '/reports', label: 'Reports & Analytics', icon: FileBarChart2 },
        { to: '/settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  const renderSidebarContent = (isMobile: boolean) => {
    const isCollapsed = isMobile ? false : collapsed;

    return (
      <div className="flex h-full flex-col bg-[#0a0f1a] border-r border-slate-800/80">
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20 ring-1 ring-white/10">
              <ShieldAlert className="h-5 w-5" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm font-extrabold tracking-wider text-white">CYBER-NIDS</h1>
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-400">
                  SOC Sentinel
                </p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800/80 hover:text-white transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Grouped Navigation Menu */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group, gIdx) => (
            <div key={group.title}>
              {!isCollapsed ? (
                <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  {group.title}
                </p>
              ) : (
                gIdx > 0 && <div className="mx-3 mb-3 border-t border-slate-800/80" />
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={() => isMobile && setMobileOpen(false)}
                      title={isCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150 ${
                          isActive
                            ? 'bg-gradient-to-r from-cyan-500/15 via-blue-600/10 to-transparent text-cyan-300 border border-cyan-500/25 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]'
                            : 'text-slate-400 border border-transparent hover:bg-slate-800/50 hover:text-slate-100'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                          )}
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              isActive
                                ? 'text-cyan-400'
                                : 'text-slate-400 group-hover:text-slate-200'
                            }`}
                          />
                          {!isCollapsed && <span className="truncate">{item.label}</span>}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Operator Profile Footer */}
        <div className="border-t border-slate-800/80 p-3">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-[#0e1422] p-2.5">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-slate-800 to-slate-900 text-xs font-bold text-cyan-400 border border-slate-700/80 font-mono">
                {user?.username?.substring(0, 2).toUpperCase() || 'AD'}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0e1422] bg-emerald-500" />
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-200">
                    {user?.username || 'admin'}
                  </p>
                  <p className="truncate text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    {user?.role || 'SOC Analyst'}
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex shrink-0 flex-col transition-all duration-300 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
