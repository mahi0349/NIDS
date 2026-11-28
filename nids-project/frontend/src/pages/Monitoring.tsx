import React, { useState, useEffect } from 'react';
import { Radio, Play, Square, ShieldAlert, Terminal } from 'lucide-react';
import { monitoringApi } from '../services/api';
import { Badge } from '../components/common/Badge';
import { Skeleton } from '../components/common/Skeleton';
import { useToast } from '../components/common/Toast';
import { MonitoringStatus } from '../types';

export const Monitoring: React.FC = () => {
  const [status, setStatus] = useState<MonitoringStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionInProgress, setActionInProgress] = useState<boolean>(false);

  const toast = useToast();

  const fetchStatus = async () => {
    try {
      const res = await monitoringApi.getStatus();
      setStatus(res);
    } catch (e) {
      toast.error('Failed to get live monitoring status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleStart = async () => {
    setActionInProgress(true);
    try {
      const res = await monitoringApi.start();
      toast.success(res.message);
      fetchStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to start live capture');
    } finally {
      setActionInProgress(false);
    }
  };

  const handleStop = async () => {
    setActionInProgress(true);
    try {
      const res = await monitoringApi.stop();
      toast.info(res.message);
      fetchStatus();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to stop capture');
    } finally {
      setActionInProgress(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800/70 pb-5">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
          Live Network Packet Capture
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Real-time packet sniffer and continuous ML feature-extraction pipeline
        </p>
      </div>

      {/* Live Status Banner */}
      <div className="soc-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`p-3.5 rounded-xl border ${
                status?.is_running
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 shadow-[0_0_20px_-4px_rgba(244,63,94,0.3)]'
                  : 'bg-[#090d16] text-slate-400 border-slate-800'
              }`}
            >
              <Radio className={`h-6 w-6 ${status?.is_running ? 'animate-pulse text-rose-500' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base font-bold text-white">Packet Sniffer Status</h3>
                {loading ? (
                  <Skeleton className="h-5 w-24" />
                ) : (
                  <Badge variant={status?.is_running ? 'critical' : 'neutral'} pulse={status?.is_running}>
                    {status?.is_running ? 'ACTIVE SNIFFING' : 'STOPPED'}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {loading ? 'Querying monitoring daemon...' : status?.message || 'Ready to capture packets.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {status?.is_running ? (
              <button
                onClick={handleStop}
                disabled={actionInProgress}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-600/25 hover:bg-rose-500 disabled:opacity-50 transition-all"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Stop Sniffing</span>
              </button>
            ) : (
              <button
                onClick={handleStart}
                disabled={actionInProgress || loading}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 transition-all"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Start Live Sniffing</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Packet Counter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-800/80 pt-4 text-xs font-mono">
          <div className="bg-[#090d16] p-4 rounded-xl border border-slate-800/80 flex justify-between items-center">
            <span className="text-slate-400">Packets Captured</span>
            {loading ? (
              <Skeleton className="h-6 w-16" />
            ) : (
              <span className="text-xl font-bold text-cyan-400">
                {status?.packets_captured?.toLocaleString() || 0}
              </span>
            )}
          </div>
          <div className="bg-[#090d16] p-4 rounded-xl border border-slate-800/80 flex justify-between items-center">
            <span className="text-slate-400">Capture Started</span>
            {loading ? (
              <Skeleton className="h-4 w-24" />
            ) : (
              <span className="text-xs text-slate-200">
                {status?.start_time ? new Date(status.start_time).toLocaleTimeString() : 'N/A'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Permissions & Governance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="soc-card rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Terminal className="h-4 w-4 text-cyan-400" />
            <span>Windows &amp; OS Driver Requirements</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Live packet sniffing operates at Layer 2/3 and automatically uses simulation fallback if raw capture drivers are absent:
          </p>
          <div className="space-y-2.5 text-xs text-slate-400">
            <div className="rounded-xl bg-[#090d16] p-3 border border-slate-800 space-y-1">
              <strong className="text-slate-200 block">1. Npcap Driver (Windows)</strong>
              <p>
                Install Npcap in &quot;WinPcap API-compatible Mode&quot; from{' '}
                <a
                  href="https://npcap.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-cyan-400 underline"
                >
                  https://npcap.com
                </a>
                .
              </p>
            </div>
            <div className="rounded-xl bg-[#090d16] p-3 border border-slate-800 space-y-1">
              <strong className="text-slate-200 block">2. Python Scapy Library</strong>
              <p className="font-mono text-cyan-400">pip install scapy</p>
            </div>
            <div className="rounded-xl bg-[#090d16] p-3 border border-slate-800 space-y-1">
              <strong className="text-slate-200 block">3. Administrator Privileges</strong>
              <p>Run the backend as Administrator on Windows to bind raw network interfaces.</p>
            </div>
          </div>
        </div>

        <div className="soc-card rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <ShieldAlert className="h-4 w-4 text-rose-400" />
            <span>Ethical, Legal &amp; Privacy Guidelines</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            As a defensive Security Operations platform, strict safeguards apply:
          </p>
          <ul className="text-xs text-slate-400 space-y-2.5 list-disc list-inside leading-relaxed">
            <li>
              <strong className="text-slate-200">Authorized Networks Only:</strong> Capture traffic strictly on local networks or authorized testbeds.
            </li>
            <li>
              <strong className="text-slate-200">Header Inspection Only:</strong> Evaluates flow timing, byte counts, and TCP flags without inspecting payload contents.
            </li>
            <li>
              <strong className="text-slate-200">Zero Offensive Capabilities:</strong> No port scanning, exploit generation, or packet injection.
            </li>
            <li>
              <strong className="text-slate-200">Independent CSV Engine:</strong> CSV analysis, model training, and dashboard telemetry operate independently of live capture.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
