import React, { useState, useEffect } from 'react';
import {
  FileBarChart2,
  Download,
  Printer,
  Calendar,
  FileSpreadsheet,
  ShieldCheck,
  ShieldAlert,
  Activity,
  Layers,
  RefreshCw,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { reportsApi } from '../services/api';
import { Badge } from '../components/common/Badge';
import { useToast } from '../components/common/Toast';

export const Reports: React.FC = () => {
  const [days, setDays] = useState<number>(30);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [exportingTraffic, setExportingTraffic] = useState<boolean>(false);
  const [exportingAlerts, setExportingAlerts] = useState<boolean>(false);

  const toast = useToast();

  const loadReport = async () => {
    setLoading(true);
    try {
      const data = await reportsApi.getSummary(days);
      setSummary(data);
    } catch (e) {
      toast.error('Failed to generate report analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [days]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportTraffic = async () => {
    setExportingTraffic(true);
    try {
      await reportsApi.downloadTrafficCsv();
      toast.success('Traffic CSV exported successfully');
    } catch (e) {
      toast.error('Failed to export traffic CSV');
    } finally {
      setExportingTraffic(false);
    }
  };

  const handleExportAlerts = async () => {
    setExportingAlerts(true);
    try {
      await reportsApi.downloadAlertsCsv();
      toast.success('Alerts CSV exported successfully');
    } catch (e) {
      toast.error('Failed to export alerts CSV');
    } finally {
      setExportingAlerts(false);
    }
  };

  return (
    <div className="space-y-6 print:m-0 print:p-0">
      {/* Page Header (Hidden on print) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Security Analytics & Reports</h2>
          <p className="text-xs text-slate-400">
            Export comprehensive security telemetry, model evaluation benchmarks, and intrusion incident records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Time range selector */}
          <div className="flex items-center gap-2 rounded-lg bg-[#111726] border border-slate-700 p-1 text-xs">
            <Calendar className="h-3.5 w-3.5 text-cyan-400 ml-2" />
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="bg-transparent text-slate-200 focus:outline-none pr-2 py-1 text-xs"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
              <option value={365}>Last 1 Year</option>
            </select>
          </div>

          <button
            onClick={handleExportTraffic}
            disabled={exportingTraffic}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111726] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-[#182032] hover:text-white transition-all disabled:opacity-50"
          >
            <Download className={`h-4 w-4 ${exportingTraffic ? 'animate-bounce text-cyan-400' : 'text-cyan-400'}`} />
            <span>{exportingTraffic ? 'Exporting...' : 'Export Traffic CSV'}</span>
          </button>

          <button
            onClick={handleExportAlerts}
            disabled={exportingAlerts}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111726] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-[#182032] hover:text-white transition-all disabled:opacity-50"
          >
            <Download className={`h-4 w-4 ${exportingAlerts ? 'animate-bounce text-rose-400' : 'text-rose-400'}`} />
            <span>{exportingAlerts ? 'Exporting...' : 'Export Alerts CSV'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20"
          >
            <Printer className="h-4 w-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Printable Report Document Card */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#111726] p-8 shadow-xl space-y-8 print:border-none print:bg-white print:text-black">
        {/* Report Official Title Header */}
        <div className="flex items-start justify-between border-b border-slate-800 print:border-gray-300 pb-6">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white print:text-black">
              NETWORK INTRUSION DETECTION SYSTEM REPORT
            </h1>
            <p className="text-xs text-slate-400 print:text-gray-600 mt-1">
              Automated SOC Incident, ML Classification, and Threat Intelligence Summary
            </p>
          </div>
          <div className="text-right text-xs font-mono text-slate-400 print:text-gray-600">
            <p>Generated: {new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC</p>
            <p>Period: Past {days} Days</p>
          </div>
        </div>

        {/* 4 Summary Metric Columns */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-800 print:border-gray-300 p-4 bg-[#0c101c] print:bg-gray-50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-gray-600 block">
              Analyzed Packets
            </span>
            <span className="text-2xl font-black font-mono text-white print:text-black mt-1 block">
              {summary?.total_traffic.toLocaleString() || '0'}
            </span>
          </div>

          <div className="rounded-xl border border-slate-800 print:border-gray-300 p-4 bg-[#0c101c] print:bg-gray-50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-gray-600 block">
              Benign Flow Count
            </span>
            <span className="text-2xl font-black font-mono text-emerald-400 print:text-emerald-700 mt-1 block">
              {summary?.normal_traffic.toLocaleString() || '0'}
            </span>
          </div>

          <div className="rounded-xl border border-slate-800 print:border-gray-300 p-4 bg-[#0c101c] print:bg-gray-50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-gray-600 block">
              Malicious Intrusions
            </span>
            <span className="text-2xl font-black font-mono text-rose-400 print:text-rose-700 mt-1 block">
              {summary?.attack_traffic.toLocaleString() || '0'}
            </span>
          </div>

          <div className="rounded-xl border border-slate-800 print:border-gray-300 p-4 bg-[#0c101c] print:bg-gray-50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-gray-600 block">
              Intrusion Rate
            </span>
            <span className="text-2xl font-black font-mono text-amber-400 print:text-amber-700 mt-1 block">
              {summary && summary.total_traffic > 0
                ? ((summary.attack_traffic / summary.total_traffic) * 100).toFixed(1)
                : '0.0'}%
            </span>
          </div>
        </div>

        {/* Traffic Trends Chart */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 print:text-black">
            Intrusion & Normal Traffic Volume Trend
          </h3>
          <div className="h-56 w-full border border-slate-800 print:border-gray-300 rounded-xl p-4 bg-[#0c101c] print:bg-gray-50">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary?.detection_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area type="monotone" dataKey="normal" stroke="#10b981" fill="#10b981" fillOpacity={0.2} name="Normal" />
                <Area type="monotone" dataKey="attack" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.2} name="Attack" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Attack Category and Severity Distribution Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Categories */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 print:text-black">
              Attacks by Category
            </h3>
            <div className="border border-slate-800 print:border-gray-300 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#0c101c] print:bg-gray-100 text-slate-400 print:text-gray-600 border-b border-slate-800 print:border-gray-300">
                  <tr>
                    <th className="p-3">Category</th>
                    <th className="p-3 text-right">Detection Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 print:divide-gray-200">
                  {(!summary?.attack_categories || summary.attack_categories.length === 0) ? (
                    <tr>
                      <td colSpan={2} className="p-4 text-center text-slate-500">No attack categories detected</td>
                    </tr>
                  ) : (
                    summary.attack_categories.map((c: any) => (
                      <tr key={c.category} className="hover:bg-slate-800/30">
                        <td className="p-3 font-bold text-slate-200 print:text-black">{c.category}</td>
                        <td className="p-3 text-right text-rose-400 print:text-rose-700 font-bold">{c.count.toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Severity */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 print:text-black">
              Alerts by Severity Level
            </h3>
            <div className="border border-slate-800 print:border-gray-300 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#0c101c] print:bg-gray-100 text-slate-400 print:text-gray-600 border-b border-slate-800 print:border-gray-300">
                  <tr>
                    <th className="p-3">Risk Severity</th>
                    <th className="p-3 text-right">Alert Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 print:divide-gray-200">
                  {(!summary?.severity_breakdown || summary.severity_breakdown.length === 0) ? (
                    <tr>
                      <td colSpan={2} className="p-4 text-center text-slate-500">No alerts logged</td>
                    </tr>
                  ) : (
                    summary.severity_breakdown.map((s: any) => (
                      <tr key={s.severity} className="hover:bg-slate-800/30">
                        <td className="p-3 uppercase font-bold text-slate-200 print:text-black">{s.severity}</td>
                        <td className="p-3 text-right font-bold text-amber-400 print:text-amber-700">{s.count.toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Model Performance Comparison in Report */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 print:text-black">
            Trained Classifier Benchmark Metrics
          </h3>
          <div className="border border-slate-800 print:border-gray-300 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0c101c] print:bg-gray-100 text-slate-400 print:text-gray-600 border-b border-slate-800 print:border-gray-300">
                <tr>
                  <th className="p-3">Model Architecture</th>
                  <th className="p-3">Accuracy</th>
                  <th className="p-3">Precision</th>
                  <th className="p-3">Recall</th>
                  <th className="p-3">F1 Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-gray-200">
                {(summary?.models || []).map((m: any) => (
                  <tr key={m.name} className="hover:bg-slate-800/30">
                    <td className="p-3 font-bold text-white print:text-black">{m.name}</td>
                    <td className="p-3 text-slate-200 print:text-black">{(m.accuracy * 100).toFixed(1)}%</td>
                    <td className="p-3 text-slate-200 print:text-black">{(m.precision * 100).toFixed(1)}%</td>
                    <td className="p-3 text-slate-200 print:text-black">{(m.recall * 100).toFixed(1)}%</td>
                    <td className="p-3 text-cyan-400 print:text-blue-700 font-bold">{(m.f1_score * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sign-off footer */}
        <div className="border-t border-slate-800 print:border-gray-300 pt-6 flex justify-between text-xs text-slate-500 print:text-gray-600">
          <p>Certified by: NIDS Security Operations Automated Analyzer</p>
          <p>Confidential & Proprietary Cybersecurity Telemetry</p>
        </div>
      </div>
    </div>
  );
};
