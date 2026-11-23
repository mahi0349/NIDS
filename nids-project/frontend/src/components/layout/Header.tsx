import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ShieldCheck, Clock, Server } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi } from '../../services/api';
import { SecurityAlert } from '../../types';

export const Header: React.FC = () => {
  const { user } = useAuth();
  const [time, setTime] = useState<string>('');
  const [recentAlerts, setRecentAlerts] = useState<SecurityAlert[]>([]);
  const [showAlertMenu, setShowAlertMenu] = useState<boolean>(false);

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

  return (
    <header className="flex h-16 items-center justify-between border-b border-[#1e293b] bg-[#0c101c]/80 backdrop-blur-md px-6">
      {/* Left status indicators */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 text-xs">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <span className="font-medium text-slate-300">SYSTEM SECURE</span>
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 border-l border-slate-800 pl-6">
          <Server className="h-3.5 w-3.5 text-cyan-400" />
          <span>Local Engine: <strong className="text-slate-200">SQLite + Scikit-Learn</strong></span>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-4">
        {/* Clock */}
        <div className="hidden sm:flex items-center gap-2 rounded-lg bg-[#111726] border border-[#1e293b] px-3 py-1.5 text-xs text-slate-300 font-mono">
          <Clock className="h-3.5 w-3.5 text-cyan-400" />
          <span>{time}</span>
        </div>

        {/* Alerts Bell Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowAlertMenu(!showAlertMenu)}
            className="relative rounded-lg p-2 text-slate-400 hover:bg-[#182032] hover:text-white transition-colors border border-transparent hover:border-slate-700"
          >
            <Bell className="h-4 w-4" />
            {recentAlerts.some((a) => a.status === 'new') && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#0c101c]" />
            )}
          </button>

          {showAlertMenu && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-800 bg-[#111726] p-3 shadow-2xl z-50">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Security Alerts</h4>
                <Link
                  to="/alerts"
                  onClick={() => setShowAlertMenu(false)}
                  className="text-[11px] text-cyan-400 hover:underline"
                >
                  View all
                </Link>
              </div>
              {recentAlerts.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">No alerts recorded</p>
              ) : (
                <div className="space-y-2">
                  {recentAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="rounded-lg border border-slate-800/80 bg-[#151c2d] p-2 text-xs hover:border-slate-700"
                    >
                      <div className="flex items-center justify-between">
                        <span className={`font-semibold uppercase ${
                          alert.severity === 'critical' ? 'text-rose-400' : 'text-amber-400'
                        }`}>
                          {alert.attack_category}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString() : ''}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-1">
                        {alert.source_ip} &rarr; {alert.destination_ip}
                      </p>
                    </div>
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
