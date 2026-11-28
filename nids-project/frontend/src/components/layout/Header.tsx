import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Clock, Server, Menu, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { dashboardApi } from '../../services/api';
import { SecurityAlert } from '../../types';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const [time, setTime] = useState<string>('');
  const [recentAlerts, setRecentAlerts] = useState<SecurityAlert[]>([]);
  const [showAlertMenu, setShowAlertMenu] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC');
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const alerts = await dashboardApi.getRecentAlerts(5);
        setRecentAlerts(alerts);
      } catch (e) {
        // Silent fail
      }
    };
    loadAlerts();
    const interval = setInterval(loadAlerts, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowAlertMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = recentAlerts.filter((a) => a.status === 'new').length;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 bg-[#0a0f1a]/90 backdrop-blur-md px-4 sm:px-6">
      {/* Left status indicators & mobile menu trigger */}
      <div className="flex items-center gap-3 sm:gap-5">
        <button
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-slate-800 bg-[#0e1422] p-2 text-slate-300 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 hidden sm:block" />
          <span className="font-semibold tracking-wide text-emerald-300">SOC ONLINE</span>
        </div>

        <div className="hidden md:flex items-center gap-2 border-l border-slate-800/80 pl-5 text-xs text-slate-400">
          <Server className="h-3.5 w-3.5 text-cyan-400" />
          <span>
            Engine: <strong className="font-semibold text-slate-200">Scikit-Learn + SQLite</strong>
          </span>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* UTC Clock */}
        <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-800/90 bg-[#0e1422] px-3 py-1.5 text-[11px] font-mono text-slate-300">
          <Clock className="h-3.5 w-3.5 text-cyan-400" />
          <span>{time}</span>
        </div>

        {/* Alerts Bell Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowAlertMenu(!showAlertMenu)}
            className="relative flex items-center gap-1.5 rounded-lg border border-slate-800/90 bg-[#0e1422] p-2 text-slate-300 hover:border-slate-700 hover:bg-slate-800/80 hover:text-white transition-colors"
            aria-label="Toggle recent alerts"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-bold text-white shadow-sm shadow-rose-500/40">
                {unreadCount}
              </span>
            )}
          </button>

          {showAlertMenu && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-800 bg-[#0e1422] p-3.5 shadow-2xl z-50 ring-1 ring-white/5">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5 mb-2.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Recent Security Alerts
                  </h4>
                  {unreadCount > 0 && (
                    <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-400">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <Link
                  to="/alerts"
                  onClick={() => setShowAlertMenu(false)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
                >
                  View console <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              {recentAlerts.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No security alerts recorded
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                  {recentAlerts.map((alert) => (
                    <Link
                      key={alert.id}
                      to="/alerts"
                      onClick={() => setShowAlertMenu(false)}
                      className="block rounded-lg border border-slate-800/80 bg-[#090d16] p-2.5 text-xs hover:border-cyan-500/30 hover:bg-[#111827] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-semibold uppercase tracking-wide ${
                            alert.severity === 'critical'
                              ? 'text-rose-400'
                              : alert.severity === 'high'
                              ? 'text-amber-400'
                              : 'text-cyan-400'
                          }`}
                        >
                          {alert.attack_category}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString() : ''}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                        {alert.source_ip} &rarr; {alert.destination_ip}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
