import React, { useState, useEffect } from 'react';
import { Download, Printer, Calendar } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { reportsApi } from '../services/api';
import { Skeleton, ChartSkeleton } from '../components/common/Skeleton';
import { useToast } from '../components/common/Toast';

const TOOLTIP_STYLE = {
  backgroundColor: '#0b101b',
  borderColor: '#1e293b',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#e2e8f0',
};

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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/70 pb-5 print:hidden">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Security Analytics &amp; Reports
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Export comprehensive security telemetry, model evaluation benchmarks, and intrusion incident records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg bg-[#0e1422] border border-slate-700/80 px-2.5 py-1.5 text-xs">
            <Calendar className="h-3.5 w-3.5 text-cyan-400" />
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="bg-transparent text-slate-200 focus:outline-none text-xs"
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0e1422] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/40 hover:bg-slate-800/80 hover:text-white transition-all disabled:opacity-50"
          >
            <Download className={`h-3.5 w-3.5 text-cyan-400 ${exportingTraffic ? 'animate-bounce' : ''}`} />
            <span>{exportingTraffic ? 'Exporting...' : 'Export Traffic CSV'}</span>
          </button>

          <button
            onClick={handleExportAlerts}
            disabled={exportingAlerts}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0e1422] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-rose-500/40 hover:bg-slate-800/80 hover:text-white transition-all disabled:opacity-50"
          >
            <Download className={`h-3.5 w-3.5 text-rose-400 ${exportingAlerts ? 'animate-bounce' : ''}`} />
            <span>{exportingAlerts ? 'Exporting...' : 'Export Alerts CSV'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:from-blue-500 hover:to-cyan-500 shadow-lg shadow-cyan-500/20"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Printable Report Document Card */}
      <div className="soc-card rounded-2xl p-6 sm:p-8 space-y-8 print:border-none print:bg-white print:text-black print:shadow-none">
        {/* Report Official Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 print:border-gray-300 pb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white print:text-black">
              NETWORK INTRUSION DETECTION SYSTEM REPORT
            </h1>
            <p className="text-xs text-slate-400 print:text-gray-600 mt-1">
              Automated SOC Incident, ML Classification, and Threat Intelligence Summary
            </p>
          </div>
          <div className="sm:text-right text-xs font-mono text-slate-400 print:text-gray-600">
            <p>Generated: {new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC</p>
            <p>Period: Past {days} Days</p>
          </div>
        </div>

        {/* 4 Summary Metric Columns */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: 'Analyzed Packets',
              val: summary?.total_traffic?.toLocaleString() || '0',
              color: 'text-white print:text-black',
            },
            {
              label: 'Benign Flow Count',
              val: summary?.normal_traffic?.toLocaleString() || '0',
              color: 'text-emerald-400 print:text-emerald-700',
            },
            {
              label: 'Malicious Intrusions',
              val: summary?.attack_traffic?.toLocaleString() || '0',
              color: 'text-rose-400 print:text-rose-700',
            },
            {
              label: 'Intrusion Rate',
              val: `${
                summary && summary.total_traffic > 0
                  ? ((summary.attack_traffic / summary.total_traffic) * 100).toFixed(1)
                  : '0.0'
              }%`,
              color: 'text-amber-400 print:text-amber-700',
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-800 print:border-gray-300 p-4 bg-[#090d16] print:bg-gray-50"
            >
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 print:text-gray-600 block">
                {item.label}
              </span>
              {loading ? (
                <Skeleton className="h-7 w-20 mt-2" />
              ) : (
                <span className={`text-2xl font-extrabold font-mono mt-1 block ${item.color}`}>
                  {item.val}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Traffic Trends Chart */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-slate-300 print:text-black">
            Intrusion &amp; Normal Traffic Volume Trend
          </h3>
          <div className="h-56 w-full border border-slate-800 print:border-gray-300 rounded-xl p-4 bg-[#090d16] print:bg-gray-50">
            {loading ? (
              <ChartSkeleton heightClass="h-48" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={summary?.detection_trends || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Area type="monotone" dataKey="normal" stroke="#10b981" fill="#10b981" fillOpacity={0.2} name="Normal" />
                  <Area type="monotone" dataKey="attack" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.2} name="Attack" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Attack Category and Severity Distribution Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-slate-300 print:text-black">
              Attacks by Category
            </h3>
            <div className="border border-slate-800 print:border-gray-300 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#090d16] print:bg-gray-100 text-slate-400 print:text-gray-600 border-b border-slate-800 print:border-gray-300">
                  <tr>
                    <th className="p-3">Category</th>
                    <th className="p-3 text-right">Detection Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 print:divide-gray-200">
                  {!summary?.attack_categories || summary.attack_categories.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="p-5 text-center text-slate-500">
                        No attack categories detected
                      </td>
                    </tr>
                  ) : (
                    summary.attack_categories.map((c: any) => (
                      <tr key={c.category} className="hover:bg-slate-800/30">
                        <td className="p-3 font-bold text-slate-200 print:text-black">{c.category}</td>
                        <td className="p-3 text-right text-rose-400 print:text-rose-700 font-bold">
                          {c.count.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-slate-300 print:text-black">
              Alerts by Severity Level
            </h3>
            <div className="border border-slate-800 print:border-gray-300 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#090d16] print:bg-gray-100 text-slate-400 print:text-gray-600 border-b border-slate-800 print:border-gray-300">
                  <tr>
                    <th className="p-3">Risk Severity</th>
                    <th className="p-3 text-right">Alert Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 print:divide-gray-200">
                  {!summary?.severity_breakdown || summary.severity_breakdown.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="p-5 text-center text-slate-500">
                        No alerts logged
                      </td>
                    </tr>
                  ) : (
                    summary.severity_breakdown.map((s: any) => (
                      <tr key={s.severity} className="hover:bg-slate-800/30">
                        <td className="p-3 uppercase font-bold text-slate-200 print:text-black">
                          {s.severity}
                        </td>
                        <td className="p-3 text-right font-bold text-amber-400 print:text-amber-700">
                          {s.count.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Model Performance Comparison */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-slate-300 print:text-black">
            Trained Classifier Benchmark Metrics
          </h3>
          <div className="border border-slate-800 print:border-gray-300 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#090d16] print:bg-gray-100 text-slate-400 print:text-gray-600 border-b border-slate-800 print:border-gray-300">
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
                    <td className="p-3 text-slate-200 print:text-black">
                      {(m.accuracy * 100).toFixed(1)}%
                    </td>
                    <td className="p-3 text-slate-200 print:text-black">
                      {(m.precision * 100).toFixed(1)}%
                    </td>
                    <td className="p-3 text-slate-200 print:text-black">
                      {(m.recall * 100).toFixed(1)}%
                    </td>
                    <td className="p-3 text-cyan-400 print:text-blue-700 font-bold">
                      {(m.f1_score * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sign-off footer */}
        <div className="border-t border-slate-800 print:border-gray-300 pt-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-500 print:text-gray-600">
          <p>Certified by: NIDS Security Operations Automated Analyzer</p>
          <p>Confidential &amp; Proprietary Cybersecurity Telemetry</p>
        </div>
      </div>
    </div>
  );
};
