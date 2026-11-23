import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ShieldCheck,
  ShieldAlert,
  Percent,
  AlertTriangle,
  BrainCircuit,
  Database,
  ArrowUpRight,
  RefreshCw,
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
  normal: '#10b981', // emerald
  attack: '#f43f5e', // rose
  critical: '#e11d48',
  high: '#f59e0b',
  medium: '#eab308',
  low: '#3b82f6',
  categories: ['#f43f5e', '#ec4899', '#8b5cf6', '#3b82f6', '#06b6d4', '#10b981'],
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

  return (
    <div className="space-y-6">
      {/* Top Banner & Refresh */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">SOC Telemetry & Overview</h2>
          <p className="text-xs text-slate-400">
            Real-time intrusion detection analytics powered by local machine learning
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-slate-500 bg-[#111726] border border-slate-800 px-2.5 py-1 rounded-md">
            All metrics calculated from SQLite database
          </span>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111726] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-[#182032] hover:text-white transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 6 Key Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Traffic"
          value={summary?.total_traffic.toLocaleString() || '0'}
          subtitle="Packets logged"
          icon={Activity}
          variant="cyan"
          loading={loading}
        />
        <StatCard
          title="Normal Traffic"
          value={summary?.normal_traffic.toLocaleString() || '0'}
          subtitle="Benign traffic"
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
          subtitle="Attack vs analyzed"
          icon={Percent}
          variant="amber"
          loading={loading}
        />
        <StatCard
          title="Critical Alerts"
          value={summary?.critical_alerts || '0'}
          subtitle="Immediate action"
          icon={AlertTriangle}
          variant="rose"
          loading={loading}
        />
        <StatCard
          title="Total Alerts"
          value={summary?.total_alerts || '0'}
          subtitle={`${summary?.new_alerts || 0} unacknowledged`}
          icon={AlertTriangle}
          variant="blue"
          loading={loading}
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Traffic Volume Trend Chart (2 cols) */}
        <div className="lg:col-span-2 rounded-xl border border-[#1e293b] bg-[#111726] p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Traffic Volume & Detection History</h3>
              <p className="text-xs text-slate-400">Normal vs malicious packets over time</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Normal
              </span>
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Attack
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            {trends.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No traffic data recorded yet. Upload CSV or generate demo traffic.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorNormal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorAttack" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                    labelStyle={{ color: '#e2e8f0', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="normal" stroke="#10b981" fillOpacity={1} fill="url(#colorNormal)" name="Normal" />
                  <Area type="monotone" dataKey="attack" stroke="#f43f5e" fillOpacity={1} fill="url(#colorAttack)" name="Attack" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Normal vs Attack Distribution Pie Chart */}
        <div className="rounded-xl border border-[#1e293b] bg-[#111726] p-5 shadow-lg">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white">Detection Classification</h3>
            <p className="text-xs text-slate-400">Ratio of normal vs intrusive traffic</p>
          </div>
          <div className="h-64 w-full">
            {!summary || (summary.normal_traffic + summary.attack_traffic === 0) ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No classification records available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={normalVsAttackData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {normalVsAttackData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Attack Category and Severity Distribution Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attack Categories */}
        <div className="rounded-xl border border-[#1e293b] bg-[#111726] p-5 shadow-lg">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white">Attack Category Distribution</h3>
            <p className="text-xs text-slate-400">Classified intrusion types (DoS, Probe, R2L, U2R)</p>
          </div>
          <div className="h-60 w-full">
            {attackDist.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No attack categories logged
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attackDist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="category" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                  />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Occurrences" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Severity Breakdown */}
        <div className="rounded-xl border border-[#1e293b] bg-[#111726] p-5 shadow-lg">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white">Alert Severity Breakdown</h3>
            <p className="text-xs text-slate-400">Threat risk distribution</p>
          </div>
          <div className="h-60 w-full">
            {severityDist.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No security alerts logged
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severityDist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="severity" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                  />
                  <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Alerts" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Model & Dataset Status + Recent Activity Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Models & System Health (1 col) */}
        <div className="rounded-xl border border-[#1e293b] bg-[#111726] p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between border-b border-[#1e293b] pb-3">
            <div>
              <h3 className="text-sm font-bold text-white">Engine & Models</h3>
              <p className="text-xs text-slate-400">Local ML Classifiers</p>
            </div>
            <Link to="/models" className="text-xs text-cyan-400 hover:underline flex items-center gap-1">
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {activeModels.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0f1523] p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded p-2 bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    <BrainCircuit className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-slate-200">{m.display_name}</p>
                      {m.is_active && <span className="text-[10px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.2 rounded font-mono">ACTIVE</span>}
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">
                      F1: {(m.f1_score * 100).toFixed(1)}% | Acc: {(m.accuracy * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
                <Badge variant={m.status === 'trained' ? 'normal' : 'neutral'} size="sm">
                  {m.status}
                </Badge>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-[#0c101c] border border-slate-800/80 p-3 text-[11px] text-slate-400 space-y-1">
            <p className="font-semibold text-slate-300">Detection Pipeline Notice:</p>
            <p>Evaluation metrics are computed on held-out test splits. Real-world performance depends on production traffic distribution.</p>
          </div>
        </div>

        {/* Recent Security Alerts (2 cols) */}
        <div className="lg:col-span-2 rounded-xl border border-[#1e293b] bg-[#111726] p-5 shadow-lg">
          <div className="flex items-center justify-between border-b border-[#1e293b] pb-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Recent Security Alerts</h3>
              <p className="text-xs text-slate-400">Triggered automatically by intrusion detections</p>
            </div>
            <Link to="/alerts" className="text-xs text-cyan-400 hover:underline flex items-center gap-1">
              View all ({summary?.total_alerts || 0}) <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 bg-[#0d121f]">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Source &rarr; Dest</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Confidence</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {recentAlerts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      No security alerts recorded.
                    </td>
                  </tr>
                ) : (
                  recentAlerts.map((alert) => (
                    <tr key={alert.id} className="hover:bg-[#151c2d] transition-colors">
                      <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
                        {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString() : 'N/A'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">
                        {alert.source_ip} &rarr; {alert.destination_ip}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-200">
                        {alert.attack_category}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge variant={alert.severity}>{alert.severity}</Badge>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-cyan-400">
                        {(alert.confidence * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`text-[11px] capitalize ${
                          alert.status === 'new' ? 'text-rose-400 font-bold' : 'text-slate-400'
                        }`}>
                          {alert.status}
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
