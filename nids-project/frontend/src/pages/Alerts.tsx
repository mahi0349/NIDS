import React, { useState, useEffect } from 'react';
import {
  BellRing,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  Eye,
  MessageSquare,
  ShieldAlert,
  AlertTriangle,
  Send,
  X,
  FileDown,
  RefreshCw,
} from 'lucide-react';
import { alertsApi, reportsApi } from '../services/api';
import { Badge } from '../components/common/Badge';
import { useToast } from '../components/common/Toast';
import { SecurityAlert } from '../types';

export const Alerts: React.FC = () => {
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [severity, setSeverity] = useState<string>('');
  const [status, setStatus] = useState<string>('');

  // Selected Alert for Investigation / Notes
  const [selectedAlert, setSelectedAlert] = useState<SecurityAlert | null>(null);
  const [noteText, setNoteText] = useState<string>('');
  const [addingNote, setAddingNote] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const toast = useToast();

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await alertsApi.list({
        page,
        page_size: pageSize,
        search: search || undefined,
        severity: severity || undefined,
        status: status || undefined,
      });
      setAlerts(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      toast.error('Failed to load security alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [page, pageSize, severity, status]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadAlerts();
  };

  const handleUpdateStatus = async (alertId: number, newStatus: string) => {
    try {
      const updated = await alertsApi.update(alertId, { status: newStatus });
      toast.success(`Alert #${alertId} marked as ${newStatus}`);
      if (selectedAlert && selectedAlert.id === alertId) {
        setSelectedAlert(updated);
      }
      loadAlerts();
    } catch (e) {
      toast.error('Failed to update alert status');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlert || !noteText.trim()) return;

    setAddingNote(true);
    try {
      const updated = await alertsApi.addNote(selectedAlert.id, noteText.trim());
      setSelectedAlert(updated);
      setNoteText('');
      toast.success('Investigation note saved');
      loadAlerts();
    } catch (e) {
      toast.error('Failed to save note');
    } finally {
      setAddingNote(false);
    }
  };

  const handleExportAlerts = async () => {
    setExporting(true);
    try {
      await reportsApi.downloadAlertsCsv();
      toast.success('Security alerts CSV exported successfully');
    } catch (e) {
      toast.error('Failed to export alerts CSV');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Security Alerts Triage</h2>
          <p className="text-xs text-slate-400">
            Investigate, acknowledge, and resolve intrusions detected by ML models
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportAlerts}
            disabled={exporting}
            className="flex items-center gap-2 rounded-lg bg-[#111726] border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-[#182032] hover:text-white transition-all shadow-sm disabled:opacity-50"
          >
            <FileDown className={`h-4 w-4 ${exporting ? 'animate-bounce text-cyan-400' : 'text-cyan-400'}`} />
            <span>{exporting ? 'Exporting...' : 'Export Alerts CSV'}</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-xl border border-[#1e293b] bg-[#111726] p-4 shadow-lg space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search alert, IP, category, description..."
              className="w-full rounded-lg border border-slate-800 bg-[#0a0d14] py-2 pl-9 pr-3 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono"
            />
          </div>

          <select
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-800 bg-[#0a0d14] px-3 py-2 text-xs text-slate-300 focus:border-cyan-500 focus:outline-none"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-800 bg-[#0a0d14] px-3 py-2 text-xs text-slate-300 focus:border-cyan-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="new">New (Unacknowledged)</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
            <option value="false_positive">False Positive</option>
          </select>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Filter
          </button>

          {(search || severity || status) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSeverity('');
                setStatus('');
                setPage(1);
              }}
              className="text-xs text-slate-400 hover:text-slate-200 underline"
            >
              Reset
            </button>
          )}
        </form>
      </div>

      {/* Alerts Table */}
      <div className="rounded-xl border border-[#1e293b] bg-[#111726] shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#0c101c] text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 px-4">Alert ID</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Attack Type</th>
                <th className="py-3 px-4">Source IP &rarr; Destination IP</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-cyan-400" />
                    Loading alerts...
                  </td>
                </tr>
              ) : alerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No alerts found. When an attack is predicted by an ML model, an alert appears here.
                  </td>
                </tr>
              ) : (
                alerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-[#151c2d] transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">#{alert.id}</td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                      {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString() : 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={alert.severity}>{alert.severity}</Badge>
                    </td>
                    <td className="py-3 px-4 font-semibold text-white">
                      {alert.attack_category}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {alert.source_ip} &rarr; {alert.destination_ip}
                    </td>
                    <td className="py-3 px-4 font-mono text-cyan-400">
                      {(alert.confidence * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[11px] font-semibold uppercase ${
                          alert.status === 'new'
                            ? 'text-rose-400 font-bold'
                            : alert.status === 'acknowledged'
                            ? 'text-amber-400'
                            : alert.status === 'resolved'
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {alert.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedAlert(alert)}
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-cyan-400"
                          title="Open Investigation Drawer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {alert.status === 'new' && (
                          <button
                            onClick={() => handleUpdateStatus(alert.id, 'acknowledged')}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-amber-400"
                            title="Acknowledge"
                          >
                            <Clock className="h-4 w-4" />
                          </button>
                        )}
                        {alert.status !== 'resolved' && (
                          <button
                            onClick={() => handleUpdateStatus(alert.id, 'resolved')}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-emerald-400"
                            title="Resolve"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-800 px-4 py-3 gap-3 bg-[#0c101c]">
          <p className="text-xs text-slate-400">
            Showing <strong className="text-slate-200">{alerts.length}</strong> of{' '}
            <strong className="text-slate-200">{total}</strong> security alerts
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 rounded border border-slate-700 bg-[#111726] px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <span className="text-xs text-slate-400 px-2 font-mono">
              Page {page} of {totalPages || 1}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="flex items-center gap-1 rounded border border-slate-700 bg-[#111726] px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Alert Investigation & Notes Drawer */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="h-full w-full max-w-lg bg-[#0f1523] border-l border-slate-800 p-6 overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="rounded p-2 bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Security Alert #{selectedAlert.id}</h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Model: {selectedAlert.model_used || 'random_forest'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedAlert(null)}
                className="rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quick Status Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleUpdateStatus(selectedAlert.id, 'acknowledged')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  selectedAlert.status === 'acknowledged'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                    : 'bg-[#111726] border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Acknowledge
              </button>
              <button
                onClick={() => handleUpdateStatus(selectedAlert.id, 'resolved')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  selectedAlert.status === 'resolved'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    : 'bg-[#111726] border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Mark Resolved
              </button>
              <button
                onClick={() => handleUpdateStatus(selectedAlert.id, 'false_positive')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  selectedAlert.status === 'false_positive'
                    ? 'bg-slate-700 text-slate-200 border-slate-500'
                    : 'bg-[#111726] border-slate-700 text-slate-400 hover:bg-slate-800'
                }`}
              >
                False Positive
              </button>
            </div>

            {/* Alert Details Card */}
            <div className="rounded-xl border border-slate-800 bg-[#0c101c] p-4 space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Severity Risk:</span>
                <Badge variant={selectedAlert.severity}>{selectedAlert.severity}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Detection Confidence:</span>
                <span className="font-mono text-cyan-400 font-bold">
                  {(selectedAlert.confidence * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Threat Vector:</span>
                <span className="font-bold text-rose-400 font-mono">{selectedAlert.attack_category}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Source:</span>
                <span className="font-mono text-slate-200">
                  {selectedAlert.source_ip}:{selectedAlert.source_port}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Target Destination:</span>
                <span className="font-mono text-slate-200">
                  {selectedAlert.destination_ip}:{selectedAlert.destination_port}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-800/80">
                <span className="text-slate-400 block mb-1">Description:</span>
                <p className="text-slate-300 leading-relaxed font-mono text-[11px] bg-[#070a10] p-2 rounded">
                  {selectedAlert.description}
                </p>
              </div>
            </div>

            {/* Investigation Notes & Audit Log */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-cyan-400" />
                <span>Analyst Investigation Notes</span>
              </h4>

              {selectedAlert.notes ? (
                <div className="rounded-xl border border-slate-800 bg-[#0c101c] p-3 text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                  {selectedAlert.notes}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">No notes added yet for this alert.</p>
              )}

              {/* Add Note Input */}
              <form onSubmit={handleAddNote} className="space-y-2">
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Enter analyst observation, containment action, or investigation findings..."
                  className="w-full rounded-lg border border-slate-700 bg-[#0a0d14] p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  rows={3}
                />
                <button
                  type="submit"
                  disabled={!noteText.trim() || addingNote}
                  className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{addingNote ? 'Saving Note...' : 'Append Investigation Note'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
