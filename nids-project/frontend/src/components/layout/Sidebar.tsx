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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, setCollapsed }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/traffic', label: 'Network Traffic', icon: Activity },
    { to: '/detection', label: 'Intrusion Detection', icon: Crosshair },
    { to: '/models', label: 'ML Models', icon: BrainCircuit },
    { to: '/datasets', label: 'Datasets', icon: Database },
    { to: '/alerts', label: 'Security Alerts', icon: BellRing },
    { to: '/reports', label: 'Reports & Analytics', icon: FileBarChart2 },
    { to: '/monitoring', label: 'Live Monitoring', icon: Radio },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside
      className={`relative flex flex-col border-r border-[#1e293b] bg-[#0c101c] transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-[#1e293b] px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-500/20">
            <ShieldAlert className="h-6 w-6" />
          </div>
          {!collapsed && (
            <div>
              <h1 className="text-sm font-bold tracking-wider text-white">CYBER-NIDS</h1>
              <p className="text-[10px] font-medium uppercase tracking-widest text-cyan-400">SOC Sentinel v1.0</p>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-[#182032] hover:text-white"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav Menu */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600/15 text-cyan-400 border border-blue-500/30 shadow-sm shadow-blue-500/10'
                    : 'text-slate-400 hover:bg-[#151c2d] hover:text-slate-200'
                }`
              }
              title={collapsed ? item.label : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* User profile footer */}
      <div className="border-t border-[#1e293b] p-3">
        <div className="flex items-center justify-between gap-3 rounded-lg bg-[#111726] p-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-cyan-400 border border-slate-700">
              {user?.username?.substring(0, 2).toUpperCase() || 'AD'}
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <p className="truncate text-xs font-semibold text-slate-200">{user?.username}</p>
                <p className="truncate text-[10px] text-slate-400 uppercase">{user?.role}</p>
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            title="Log Out"
            className="rounded p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
