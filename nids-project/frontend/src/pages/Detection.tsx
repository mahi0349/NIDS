import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Crosshair,
  BrainCircuit,
  Play,
  ShieldCheck,
  ShieldAlert,
  Info,
  Sliders,
} from 'lucide-react';
import { modelsApi } from '../services/api';
import { useToast } from '../components/common/Toast';
import { MLModel, PredictionResult } from '../types';

interface Preset {
  name: string;
  type: string;
  description: string;
  features: Record<string, any>;
}

const ATTACK_PRESETS: Preset[] = [
  {
    name: 'Standard Web Browsing (Normal)',
    type: 'normal',
    description: 'Legitimate HTTP connection with balanced upload/download and 0 errors',
    features: {
      duration: 0,
      protocol_type: 'tcp',
      service: 'http',
      flag: 'SF',
      src_bytes: 250,
      dst_bytes: 4500,
      count: 2,
      srv_count: 2,
      same_srv_rate: 1.0,
      diff_srv_rate: 0.0,
      serror_rate: 0.0,
      dst_host_count: 50,
      dst_host_srv_count: 50,
      dst_host_same_srv_rate: 1.0,
      dst_host_diff_srv_rate: 0.0,
      dst_host_serror_rate: 0.0,
    },
  },
  {
    name: 'Neptune SYN Flood (DoS Attack)',
    type: 'attack',
    description: 'High volume of half-open TCP SYN connections with S0 flag and 100% SYN errors',
    features: {
      duration: 0,
      protocol_type: 'tcp',
      service: 'private',
      flag: 'S0',
      src_bytes: 0,
      dst_bytes: 0,
      count: 250,
      srv_count: 10,
      same_srv_rate: 0.04,
      diff_srv_rate: 0.06,
      serror_rate: 1.0,
      srv_serror_rate: 1.0,
      dst_host_count: 255,
      dst_host_srv_count: 10,
      dst_host_same_srv_rate: 0.04,
      dst_host_diff_srv_rate: 0.07,
      dst_host_serror_rate: 1.0,
    },
  },
  {
    name: 'Port Scanning Reconnaissance (Probe Attack)',
    type: 'attack',
    description: 'Rapid interrogation of consecutive ports on destination host with REJ flags',
    features: {
      duration: 0,
      protocol_type: 'tcp',
      service: 'other',
      flag: 'REJ',
      src_bytes: 0,
      dst_bytes: 0,
      count: 120,
      srv_count: 1,
      same_srv_rate: 0.01,
      diff_srv_rate: 0.99,
      serror_rate: 0.0,
      dst_host_count: 255,
      dst_host_srv_count: 1,
      dst_host_same_srv_rate: 0.0,
      dst_host_diff_srv_rate: 1.0,
      dst_host_same_src_port_rate: 1.0,
    },
  },
  {
    name: 'FTP Password Brute-force (R2L Attack)',
    type: 'attack',
    description: 'Multiple failed authentication attempts on FTP control port (port 21)',
    features: {
      duration: 12,
      protocol_type: 'tcp',
      service: 'ftp',
      flag: 'SF',
      src_bytes: 140,
      dst_bytes: 320,
      num_failed_logins: 4,
      logged_in: 0,
      count: 15,
      srv_count: 15,
      same_srv_rate: 1.0,
      diff_srv_rate: 0.0,
      serror_rate: 0.0,
    },
  },
  {
    name: 'Buffer Overflow Shell Exploit (U2R Attack)',
    type: 'attack',
    description: 'Local root privilege escalation via memory corruption and su command execution',
    features: {
      duration: 25,
      protocol_type: 'tcp',
      service: 'telnet',
      flag: 'SF',
      src_bytes: 1480,
      dst_bytes: 2850,
      root_shell: 1,
      su_attempted: 1,
      num_root: 2,
      num_file_creations: 1,
      logged_in: 1,
      count: 1,
      srv_count: 1,
    },
  },
];

export const Detection: React.FC = () => {
  const [models, setModels] = useState<MLModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('random_forest');
  const [features, setFeatures] = useState<Record<string, any>>(ATTACK_PRESETS[0].features);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [predicting, setPredicting] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<string>(ATTACK_PRESETS[0].name);

  const toast = useToast();

  useEffect(() => {
    const loadModels = async () => {
      try {
        const m = await modelsApi.list();
        setModels(m.filter((x) => x.status === 'trained'));
        const active = m.find((x) => x.is_active);
        if (active) setSelectedModel(active.name);
      } catch (e) {
        // Silent
      }
    };
    loadModels();
  }, []);

  const handleSelectPreset = (preset: Preset) => {
    setActivePreset(preset.name);
    setFeatures({ ...preset.features });
    setResult(null);
  };

  const handlePredict = async () => {
    setPredicting(true);
    try {
      const res = await modelsApi.predict({
        features,
        model_name: selectedModel,
      });
      setResult(res);
      toast.info(
        `Prediction: ${res.prediction.toUpperCase()} (${(res.confidence * 100).toFixed(1)}% confidence)`
      );
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Inference failed');
    } finally {
      setPredicting(false);
    }
  };

  const handleFieldChange = (key: string, value: any) => {
    setFeatures((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-800/70 pb-5">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
          Intrusion Detection Inference Console
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Run live model inference against custom or simulated NSL-KDD packet feature vectors
        </p>
      </div>

      {/* Model Selection Bar */}
      <div className="soc-card flex flex-wrap items-center justify-between gap-4 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 p-2 text-cyan-400">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Inference Engine</h3>
            <p className="text-xs text-slate-400">Select active scikit-learn classifier pipeline</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-slate-400">Active Model:</label>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#070b13] px-3 py-2 text-xs font-semibold text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            {models.map((m) => (
              <option key={m.id} value={m.name}>
                {m.display_name} (Acc: {(m.accuracy * 100).toFixed(1)}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Presets Grid */}
      <div className="space-y-2.5">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
          Attack &amp; Normal Traffic Scenarios (Presets)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {ATTACK_PRESETS.map((p) => {
            const isSelected = activePreset === p.name;
            return (
              <button
                key={p.name}
                onClick={() => handleSelectPreset(p)}
                className={`text-left p-3.5 rounded-xl border transition-all ${
                  isSelected
                    ? 'border-cyan-500/70 bg-cyan-500/10 shadow-lg shadow-cyan-500/10 ring-1 ring-cyan-500/25'
                    : 'border-slate-800/90 bg-[#0e1422] hover:border-slate-700 hover:bg-[#131b2e]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-bold text-white leading-snug">
                    {p.name.split(' (')[0]}
                  </span>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      p.type === 'normal'
                        ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]'
                        : 'bg-rose-400 shadow-[0_0_6px_#f43f5e]'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                  {p.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feature Vector Editor & Live Result Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Features Input (2 cols) */}
        <div className="lg:col-span-2 soc-card rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">Network Flow Parameters</h3>
            </div>
            <button
              onClick={handlePredict}
              disabled={predicting}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 transition-all"
            >
              <Play className={`h-3.5 w-3.5 ${predicting ? 'animate-spin' : ''}`} />
              <span>{predicting ? 'Evaluating Vector...' : 'Execute Prediction'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Protocol Type
              </label>
              <select
                value={features.protocol_type || 'tcp'}
                onChange={(e) => handleFieldChange('protocol_type', e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value="tcp">TCP</option>
                <option value="udp">UDP</option>
                <option value="icmp">ICMP</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">Service</label>
              <input
                type="text"
                value={features.service || 'http'}
                onChange={(e) => handleFieldChange('service', e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">TCP Flag</label>
              <input
                type="text"
                value={features.flag || 'SF'}
                onChange={(e) => handleFieldChange('flag', e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Source Bytes
              </label>
              <input
                type="number"
                value={features.src_bytes ?? 0}
                onChange={(e) => handleFieldChange('src_bytes', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Destination Bytes
              </label>
              <input
                type="number"
                value={features.dst_bytes ?? 0}
                onChange={(e) => handleFieldChange('dst_bytes', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Duration (seconds)
              </label>
              <input
                type="number"
                value={features.duration ?? 0}
                onChange={(e) => handleFieldChange('duration', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Count (Same Host Past 2s)
              </label>
              <input
                type="number"
                value={features.count ?? 0}
                onChange={(e) => handleFieldChange('count', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                SYN Error Rate (0.0 - 1.0)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={features.serror_rate ?? 0}
                onChange={(e) => handleFieldChange('serror_rate', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Diff Service Rate (0.0 - 1.0)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={features.diff_srv_rate ?? 0}
                onChange={(e) => handleFieldChange('diff_srv_rate', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Failed Logins
              </label>
              <input
                type="number"
                value={features.num_failed_logins ?? 0}
                onChange={(e) => handleFieldChange('num_failed_logins', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Root Shell (0 or 1)
              </label>
              <input
                type="number"
                min="0"
                max="1"
                value={features.root_shell ?? 0}
                onChange={(e) => handleFieldChange('root_shell', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Destination Host Count
              </label>
              <input
                type="number"
                value={features.dst_host_count ?? 0}
                onChange={(e) => handleFieldChange('dst_host_count', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-[#070b13] p-2 text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Prediction Output Card (1 col) */}
        <div className="soc-card rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white border-b border-slate-800/80 pb-3.5">
              Model Inference Output
            </h3>

            {!result ? (
              <div className="py-14 text-center text-slate-500 space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-[#090d16]">
                  <Crosshair className="h-5 w-5 text-cyan-400/70 animate-pulse" />
                </div>
                <p className="text-xs leading-relaxed px-4">
                  Select a scenario preset or adjust flow parameters, then click{' '}
                  <strong className="text-slate-300">Execute Prediction</strong>.
                </p>
              </div>
            ) : (
              <div className="py-5 space-y-5">
                <div
                  className={`p-5 rounded-2xl border text-center ${
                    result.prediction === 'attack'
                      ? 'bg-rose-500/10 border-rose-500/40 text-rose-300 shadow-[0_0_24px_-6px_rgba(244,63,94,0.3)]'
                      : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 shadow-[0_0_24px_-6px_rgba(16,185,129,0.25)]'
                  }`}
                >
                  <div className="flex justify-center mb-2.5">
                    {result.prediction === 'attack' ? (
                      <ShieldAlert className="h-10 w-10 text-rose-400" />
                    ) : (
                      <ShieldCheck className="h-10 w-10 text-emerald-400" />
                    )}
                  </div>
                  <h4 className="text-lg font-extrabold uppercase tracking-wider">
                    {result.prediction === 'attack' ? 'INTRUSION DETECTED' : 'NORMAL TRAFFIC'}
                  </h4>
                  <p className="text-xs mt-1 text-slate-400 font-mono">
                    Model: {result.model_used}
                  </p>
                </div>

                {/* Confidence Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-400">Model Confidence</span>
                    <span className="font-mono text-cyan-400">
                      {(result.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        result.prediction === 'attack' ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${result.confidence * 100}%` }}
                    />
                  </div>
                </div>

                {/* Attack Category */}
                {result.prediction === 'attack' && (
                  <div className="rounded-xl bg-[#090d16] p-3.5 border border-slate-800 text-xs space-y-1.5">
                    <p className="text-slate-400">
                      <strong>Classified Category:</strong>{' '}
                      <span className="text-amber-400 font-bold font-mono">
                        {result.attack_category}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Security alert {result.alert_id ? `#${result.alert_id}` : ''} dispatched to{' '}
                      <Link to="/alerts" className="font-semibold text-cyan-400 hover:underline">
                        alerts triage console &rarr;
                      </Link>
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[#090d16] p-3 border border-slate-800/80 text-[11px] text-slate-400 flex items-start gap-2">
            <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              Real-time inference uses scikit-learn encoding and normalization pipelines persisted during training.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
