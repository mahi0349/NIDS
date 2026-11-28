import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ShieldCheck,
  ShieldAlert,
  Percent,
  AlertTriangle,
  BrainCircuit,
  ArrowUpRight,
  RefreshCw,
  Crosshair,
  BellRing,
  BarChart3,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { StatCard } from '../components/common/StatCard';
import { Badge } from '../components/common/Badge';
import { ChartSkeleton, TableSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { dashboardApi, modelsApi } from '../services/api';
import {
  DashboardSummary,
  TrafficTrend,
  AttackDistribution,
  SeverityDistribution,
  SecurityAlert,
  TrafficRecord,
  MLModel,
} from '../types';

const COLORS = {
  normal: '#10b981',
  attack: '#f43f5e',
  critical: '#f43f5e',
  high: '#f59e0b',
  medium: '#eab308',
  low: '#3b82f6',
  categories: ['#f43f5e', '#8b5cf6', '#06b6d4', '#f59e0b', '#3b82f6', '#10b981'],
};

const TOOLTIP_STYLE = {
  backgroundColor: '#0b101b',
  borderColor: '#1e293b',
  borderRadius: '10px',
  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.6)',
  fontSize: '12px',
  color: '#e2e8f0',
};

export const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trends, setTrends] = useState<TrafficTrend[]>([]);
  const [attackDist, setAttackDist] = useState<AttackDistribution[]>([]);
  const [severityDist, setSeverityDist] = useState<SeverityDistribution[]>([]);
  const [recentAlerts, setRecentAlerts] = useState<SecurityAlert[]>([]);
  const [recentTraffic, setRecentTraffic] = useState<TrafficRecord[]>([]);
  const [activeModels, setActiveModels] = useState<MLModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [sum, tr, att, sev, al, trf, mods] = await Promise.all([
        dashboardApi.getSummary(),
        dashboardApi.getTrafficTrends(30),
        dashboardApi.getAttackDistribution(),
        dashboardApi.getSeverityDistribution(),
        dashboardApi.getRecentAlerts(6),
        dashboardApi.getRecentTraffic(6),
        modelsApi.list(),
      ]);
      setSummary(sum);
      setTrends(tr);
      setAttackDist(att);
      setSeverityDist(sev);
      setRecentAlerts(al);
      setRecentTraffic(trf);
      setActiveModels(mods);
    } catch (e) {
      console.error('Failed to load dashboard data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const normalVsAttackData = summary
    ? [
        { name: 'Normal Traffic', value: summary.normal_traffic, color: COLORS.normal },
        { name: 'Detected Attacks', value: summary.attack_traffic, color: COLORS.attack },
      ]
    : [];

  const getSeverityColor = (sev: string) => {
    switch (sev.toLowerCase()) {
      case 'critical':
        return COLORS.critical;
      case 'high':
        return COLORS.high;
      case 'medium':
        return COLORS.medium;
      case 'low':
        return COLORS.low;
      default:
        return '#64748b';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top SOC Command Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/70 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              SOC Telemetry &amp; Overview
            </h2>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              Live Sync
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Real-time network intrusion telemetry, ML threat classification, and alert posture
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/detection"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0e1422] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/40 hover:bg-slate-800/80 hover:text-white transition-all"
          >
            <Crosshair className="h-3.5 w-3.5 text-cyan-400" />
            <span>Run Detection</span>
          </Link>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* 6 Key Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Traffic"
          value={summary?.total_traffic.toLocaleString() || '0'}
          subtitle={`${recentTraffic.length} recent flows`}
          icon={Activity}
          variant="cyan"
          loading={loading}
        />
        <StatCard
          title="Normal Traffic"
          value={summary?.normal_traffic.toLocaleString() || '0'}
          subtitle="Verified benign"
          icon={ShieldCheck}
          variant="emerald"
          loading={loading}
        />
        <StatCard
          title="Detected Attacks"
          value={summary?.attack_traffic.toLocaleString() || '0'}
          subtitle="Intrusions flagged"
          icon={ShieldAlert}
          variant="rose"
          loading={loading}
        />
        <StatCard
          title="Attack Rate"
          value={`${summary?.attack_percentage || 0}%`}
          subtitle="Threat ratio"
          icon={Percent}
          variant="amber"
          loading={loading}
        />
        <StatCard
          title="Critical Alerts"
          value={summary?.critical_alerts || '0'}
          subtitle="Immediate triage"
          icon={AlertTriangle}
          variant="rose"
          loading={loading}
        />
        <StatCard
          title="Total Alerts"
          value={summary?.total_alerts || '0'}
          subtitle={`${summary?.new_alerts || 0} unacknowledged`}
          icon={BellRing}
          variant="blue"
          loading={loading}
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Traffic Volume Trend Chart (2 cols) */}
        <div className="lg:col-span-2 soc-card rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                Traffic Volume &amp; Detection History
              </h3>
              <p className="text-xs text-slate-400">
                Normal vs malicious packets over the past 30 days
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_#10b981]" />
                Normal
              </span>
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_6px_#f43f5e]" />
                Attack
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {loading ? (
              <ChartSkeleton heightClass="h-64" />
            ) : trends.length === 0 ? (
              <EmptyState
                compact
                icon={Activity}
                title="No traffic timeline yet"
                description="Upload a traffic CSV or generate sample data to visualize packet trends."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorNormal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorAttack" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="#475569"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#475569"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={{ color: '#f8fafc', fontWeight: 700, marginBottom: '4px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="normal"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorNormal)"
                    name="Normal"
                  />
                  <Area
                    type="monotone"
                    dataKey="attack"
                    stroke="#f43f5e"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorAttack)"
                    name="Attack"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Normal vs Attack Classification Donut */}
        <div className="soc-card rounded-xl p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-white tracking-tight">
              Detection Classification
            </h3>
            <p className="text-xs text-slate-400">Ratio of benign vs intrusive flows</p>
          </div>

          <div className="relative h-64 w-full flex-1">
            {loading ? (
              <ChartSkeleton heightClass="h-64" />
            ) : !summary || summary.normal_traffic + summary.attack_traffic === 0 ? (
              <EmptyState
                compact
                icon={ShieldCheck}
                title="No classified flows"
                description="Run the ML detection engine on traffic records to populate this breakdown."
              />
            ) : (
              <>
                {/* Center KPI Overlay */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-6">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                    Attack Rate
                  </span>
                  <span className="font-mono text-2xl font-bold text-white tabular-nums">
                    {summary.attack_percentage}%
                  </span>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={normalVsAttackData}
                      cx="50%"
                      cy="46%"
                      innerRadius={60}
                      outerRadius={84}
                      paddingAngle={4}
                      stroke="none"
                      dataKey="value"
                    >
                      {normalVsAttackData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend
                      verticalAlign="bottom"
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '11px', color: '#cbd5e1' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Attack Category and Severity Distribution Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attack Categories */}
        <div className="soc-card rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white tracking-tight">
              Attack Category Distribution
            </h3>
            <p className="text-xs text-slate-400">
              Classified intrusion vectors (DoS, Probe, R2L, U2R)
            </p>
          </div>
          <div className="h-60 w-full">
            {loading ? (
              <ChartSkeleton heightClass="h-60" />
            ) : attackDist.length === 0 ? (
              <EmptyState
                compact
                icon={BarChart3}
                title="No attack categories logged"
                description="Detected intrusions will be grouped by attack family here."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attackDist} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="category"
                    stroke="#475569"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#475569"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(148, 163, 184, 0.06)' }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Occurrences">
                    {attackDist.map((_, idx) => (
                      <Cell
                        key={`cat-${idx}`}
                        fill={COLORS.categories[idx % COLORS.categories.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Severity Breakdown */}
        <div className="soc-card rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white tracking-tight">
              Alert Severity Breakdown
            </h3>
            <p className="text-xs text-slate-400">Threat risk distribution across open &amp; closed alerts</p>
          </div>
          <div className="h-60 w-full">
            {loading ? (
              <ChartSkeleton heightClass="h-60" />
            ) : severityDist.length === 0 ? (
              <EmptyState
                compact
                icon={AlertTriangle}
                title="No security alerts logged"
                description="Alert severity metrics appear once threats are flagged."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severityDist} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="severity"
                    stroke="#475569"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#475569"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(148, 163, 184, 0.06)' }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Alerts">
                    {severityDist.map((entry, idx) => (
                      <Cell key={`sev-${idx}`} fill={getSeverityColor(entry.severity)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Model Status + Recent Alerts Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Models & System Health (1 col) */}
        <div className="soc-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Engine &amp; Models</h3>
              <p className="text-xs text-slate-400">Local ML Classifiers</p>
            </div>
            <Link
              to="/models"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {activeModels.length === 0 && !loading ? (
              <EmptyState
                compact
                icon={BrainCircuit}
                title="No trained models"
                description="Train ML models in the ML Models console to enable detection."
              />
            ) : (
              activeModels.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-center justify-between rounded-xl border p-3 transition-colors ${
                    m.is_active
                      ? 'border-cyan-500/30 bg-cyan-500/5'
                      : 'border-slate-800/80 bg-[#090d16]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`rounded-lg p-2 border ${
                        m.is_active
                          ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}
                    >
                      <BrainCircuit className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-xs font-semibold text-slate-100">
                          {m.display_name}
                        </p>
                        {m.is_active && (
                          <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-cyan-300">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                        F1: {(m.f1_score * 100).toFixed(1)}% · Acc: {(m.accuracy * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  <Badge variant={m.status === 'trained' ? 'normal' : 'neutral'} size="sm">
                    {m.status}
                  </Badge>
                </div>
              ))
            )}
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-[#090d16] p-3 text-[11px] text-slate-400 space-y-1">
            <p className="font-semibold text-slate-300">Detection Pipeline Notice</p>
            <p className="leading-relaxed">
              Metrics are computed on held-out test splits. All dashboard counts reflect live SQLite records.
            </p>
          </div>
        </div>

        {/* Recent Security Alerts (2 cols) */}
        <div className="lg:col-span-2 soc-card rounded-xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                Recent Security Alerts
              </h3>
              <p className="text-xs text-slate-400">
                Triggered automatically by intrusion detections
              </p>
            </div>
            <Link
              to="/alerts"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090d16] px-2.5 py-1.5 text-xs font-semibold text-cyan-400 hover:border-cyan-500/30 hover:text-cyan-300 transition-colors"
            >
              View all ({summary?.total_alerts || 0}) <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800/80 bg-[#090d16] text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Source &rarr; Destination</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Confidence</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {loading ? (
                  <TableSkeleton rows={5} cols={6} />
                ) : recentAlerts.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        compact
                        icon={ShieldCheck}
                        title="No security alerts recorded"
                        description="Your network telemetry currently shows zero flagged security alerts."
                      />
                    </td>
                  </tr>
                ) : (
                  recentAlerts.map((alert) => (
                    <tr
                      key={alert.id}
                      className="hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString() : 'N/A'}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-200 whitespace-nowrap">
                        {alert.source_ip}{' '}
                        <span className="text-slate-500">&rarr;</span>{' '}
                        {alert.destination_ip}
                      </td>
                      <td className="py-3 px-4 font-semibold text-white">
                        {alert.attack_category}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={alert.severity}
                          pulse={alert.severity === 'critical' && alert.status === 'new'}
                        >
                          {alert.severity}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-cyan-400">
                        {(alert.confidence * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            alert.status === 'new'
                              ? 'bg-rose-500/15 text-rose-400'
                              : alert.status === 'acknowledged'
                              ? 'bg-amber-500/15 text-amber-400'
                              : alert.status === 'resolved'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {alert.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
