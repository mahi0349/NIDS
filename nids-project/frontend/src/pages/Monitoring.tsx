import React, { useState, useEffect } from 'react';
import {
  Radio,
  Play,
  Square,
  ShieldAlert,
  AlertTriangle,
  Info,
  CheckCircle,
  ExternalLink,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import { monitoringApi } from '../services/api';
import { Badge } from '../components/common/Badge';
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
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white">Live Network Packet Capture</h2>
        <p className="text-xs text-slate-400">
          Optional real-time packet sniffer and live feature-extraction pipeline
        </p>
      </div>

      {/* Live Status Banner */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#111726] p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-xl border ${
              status?.is_running
                ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              <Radio className={`h-6 w-6 ${status?.is_running ? 'animate-pulse text-rose-500' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Packet Sniffer Status</h3>
                <Badge variant={status?.is_running ? 'critical' : 'neutral'} pulse={status?.is_running}>
                  {status?.is_running ? 'ACTIVE SNIFFING' : 'STOPPED'}
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {status?.message || 'Ready to capture packets.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {status?.is_running ? (
              <button
                onClick={handleStop}
                disabled={actionInProgress}
                className="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-600/20 hover:bg-rose-500 disabled:opacity-50"
              >
                <Square className="h-4 w-4" />
                <span>Stop Sniffing</span>
              </button>
            ) : (
              <button
                onClick={handleStart}
                disabled={actionInProgress}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                <span>Start Live Sniffing</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Packet Counter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-800 pt-4 text-xs font-mono">
          <div className="bg-[#0c101c] p-3 rounded-xl border border-slate-800 flex justify-between items-center">
            <span className="text-slate-400">Packets Captured:</span>
            <span className="text-lg font-bold text-cyan-400">
              {status?.packets_captured?.toLocaleString() || 0}
            </span>
          </div>
          <div className="bg-[#0c101c] p-3 rounded-xl border border-slate-800 flex justify-between items-center">
            <span className="text-slate-400">Capture Started:</span>
            <span className="text-xs text-slate-300">
              {status?.start_time ? new Date(status.start_time).toLocaleTimeString() : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* Permissions and System Requirements Notice */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-[#111726] p-5 shadow-lg space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Terminal className="h-4 w-4 text-cyan-400" />
            <span>Windows & OS Driver Requirements</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Live packet sniffing operates at the data link layer (Layer 2/3) and requires specialized packet capture drivers:
          </p>
          <div className="space-y-2 text-xs text-slate-400">
            <div className="rounded-lg bg-[#0c101c] p-3 border border-slate-800 space-y-1">
              <strong className="text-slate-200 block">1. Npcap Driver (Windows):</strong>
              <p>Install the free Npcap driver in "WinPcap API-compatible Mode" from <a href="https://npcap.com/" target="_blank" rel="noreferrer" className="text-cyan-400 underline">https://npcap.com</a>.</p>
            </div>
            <div className="rounded-lg bg-[#0c101c] p-3 border border-slate-800 space-y-1">
              <strong className="text-slate-200 block">2. Python Scapy Library:</strong>
              <p className="font-mono text-cyan-400">pip install scapy</p>
            </div>
            <div className="rounded-lg bg-[#0c101c] p-3 border border-slate-800 space-y-1">
              <strong className="text-slate-200 block">3. Administrator Privileges:</strong>
              <p>The backend process must be run as Administrator on Windows to access raw network interface cards.</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111726] p-5 shadow-lg space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <ShieldAlert className="h-4 w-4 text-rose-400" />
            <span>Ethical, Legal & Privacy Guidelines</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            As an educational and defensive Security Operations tool, strict safeguards apply:
          </p>
          <ul className="text-xs text-slate-400 space-y-2 list-disc list-inside">
            <li>
              <strong className="text-slate-200">Authorized Networks Only:</strong> Strictly capture traffic on local networks or testbeds you own or have explicit authorization to monitor.
            </li>
            <li>
              <strong className="text-slate-200">Header Inspection Only:</strong> The feature extractor evaluates flow timing, packet sizes, and TCP flags; it never parses credentials, passwords, or payload contents.
            </li>
            <li>
              <strong className="text-slate-200">Zero Offensive Capabilities:</strong> This system does not perform port scans, exploit generation, or packet injection.
            </li>
            <li>
              <strong className="text-slate-200">Independent CSV Engine:</strong> The entire CSV analysis, training, and dashboard workflow operates 100% independently of live capture.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
