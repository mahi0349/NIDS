import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  Play,
  RefreshCw,
  Info,
  Check,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { modelsApi, datasetsApi } from '../services/api';
import { Badge } from '../components/common/Badge';
import { Skeleton, ChartSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { useToast } from '../components/common/Toast';
import { MLModel, Dataset } from '../types';

const TOOLTIP_STYLE = {
  backgroundColor: '#0b101b',
  borderColor: '#1e293b',
  borderRadius: '10px',
  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.6)',
  fontSize: '12px',
  color: '#e2e8f0',
};

export const Models: React.FC = () => {
  const [models, setModels] = useState<MLModel[]>([]);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<number | null>(null);
  const [training, setTraining] = useState<boolean>(false);
  const [trainingAlgo, setTrainingAlgo] = useState<string | null>(null);
  const [generatingDataset, setGeneratingDataset] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const toast = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [m, d] = await Promise.all([modelsApi.list(), datasetsApi.list()]);
      setModels(m);
      setDatasets(d);
      if (d.length > 0 && !selectedDatasetId) {
        setSelectedDatasetId(d[0].id);
      }
    } catch (e) {
      toast.error('Failed to load ML models or datasets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTrainAll = async () => {
    if (!selectedDatasetId) {
      toast.error('Please select or upload a dataset first');
      return;
    }

    setTraining(true);
    try {
      const res = await modelsApi.train({
        dataset_id: selectedDatasetId,
        algorithms: ['random_forest', 'decision_tree', 'logistic_regression'],
      });
      toast.success(res.message);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Training failed');
    } finally {
      setTraining(false);
    }
  };

  const handleGenerateDataset = async () => {
    setGeneratingDataset(true);
    try {
      const res = await datasetsApi.generateSample(1000);
      toast.success(res.message);
      await loadData();
      if (res.dataset_id) {
        setSelectedDatasetId(res.dataset_id);
      }
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to generate dataset');
    } finally {
      setGeneratingDataset(false);
    }
  };

  const handleTrainSingle = async (algo: string, displayName: string) => {
    if (!selectedDatasetId) {
      toast.error('Please select or upload a dataset first');
      return;
    }
    setTrainingAlgo(algo);
    try {
      const res = await modelsApi.train({
        dataset_id: selectedDatasetId,
        algorithms: [algo],
      });
      toast.success(`Trained ${displayName}: ${res.message}`);
      loadData();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || `Failed to train ${displayName}`);
    } finally {
      setTrainingAlgo(null);
    }
  };

  const handleActivate = async (modelId: number, displayName: string) => {
    try {
      await modelsApi.activate(modelId);
      toast.success(`${displayName} set as the primary detection model`);
      loadData();
    } catch (e) {
      toast.error('Failed to activate model');
    }
  };

  const comparisonData = models.map((m) => ({
    name: m.display_name,
    Accuracy: Number((m.accuracy * 100).toFixed(1)),
    Precision: Number((m.precision_score * 100).toFixed(1)),
    Recall: Number((m.recall * 100).toFixed(1)),
    'F1 Score': Number((m.f1_score * 100).toFixed(1)),
  }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/70 pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Machine Learning Engine
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Train, evaluate, and compare Random Forest, Decision Tree, and Logistic Regression pipelines
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {datasets.length === 0 ? (
            <button
              onClick={handleGenerateDataset}
              disabled={generatingDataset}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${generatingDataset ? 'animate-spin' : ''}`} />
              <span>{generatingDataset ? 'Generating Demo Data...' : 'Generate Demo Dataset'}</span>
            </button>
          ) : (
            <select
              value={selectedDatasetId || ''}
              onChange={(e) => setSelectedDatasetId(Number(e.target.value))}
              className="rounded-lg border border-slate-700/80 bg-[#0e1422] px-3 py-2 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  Dataset: {d.name} ({d.num_rows.toLocaleString()} rows)
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleTrainAll}
            disabled={training || datasets.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 transition-all"
          >
            <Play className={`h-3.5 w-3.5 ${training ? 'animate-spin' : ''}`} />
            <span>{training ? 'Training Algorithms...' : 'Train All 3 Algorithms'}</span>
          </button>
        </div>
      </div>

      {/* Model Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="soc-card rounded-2xl p-5 space-y-4">
              <div className="flex justify-between">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-5 w-16" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      ) : models.length === 0 ? (
        <div className="soc-card rounded-2xl">
          <EmptyState
            icon={BrainCircuit}
            title="No ML models trained yet"
            description="Select a dataset above and click 'Train All 3 Algorithms' to build your intrusion detection classifiers."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {models.map((m) => {
            let cm: number[][] = [];
            try {
              cm = JSON.parse(m.confusion_matrix || '[]');
            } catch (e) {}

            return (
              <div
                key={m.id}
                className={`soc-card rounded-2xl p-5 space-y-4 transition-all ${
                  m.is_active
                    ? 'border-cyan-500/50 shadow-[0_0_24px_-6px_rgba(6,182,212,0.25)] ring-1 ring-cyan-500/20'
                    : ''
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-white">{m.display_name}</h3>
                      {m.is_active && (
                        <span className="rounded bg-cyan-500/20 text-cyan-300 px-2 py-0.5 text-[10px] font-bold font-mono">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">{m.algorithm}</p>
                  </div>
                  <Badge variant={m.status === 'trained' ? 'normal' : 'neutral'} size="sm">
                    {m.status}
                  </Badge>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#090d16] p-3 border border-slate-800/80">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold tracking-wider">
                      Accuracy
                    </span>
                    <span className="text-lg font-bold text-white font-mono mt-0.5 block">
                      {(m.accuracy * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#090d16] p-3 border border-slate-800/80">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold tracking-wider">
                      F1 Score
                    </span>
                    <span className="text-lg font-bold text-cyan-400 font-mono mt-0.5 block">
                      {(m.f1_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#090d16] p-3 border border-slate-800/80">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold tracking-wider">
                      Precision
                    </span>
                    <span className="text-lg font-bold text-slate-100 font-mono mt-0.5 block">
                      {(m.precision_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#090d16] p-3 border border-slate-800/80">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold tracking-wider">
                      Recall
                    </span>
                    <span className="text-lg font-bold text-slate-100 font-mono mt-0.5 block">
                      {(m.recall * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Confusion Matrix Visualizer */}
                {cm.length === 2 && (
                  <div>
                    <h4 className="text-[10px] uppercase tracking-[0.08em] text-slate-400 font-bold mb-2">
                      Test Split Confusion Matrix
                    </h4>
                    <div className="grid grid-cols-2 gap-1.5 text-center text-[11px] font-mono">
                      <div className="bg-emerald-950/35 border border-emerald-500/25 p-2 rounded-lg">
                        <span className="text-[9px] text-emerald-400 block">TN (Normal)</span>
                        <strong className="text-white text-xs">{cm[0]?.[0] ?? 0}</strong>
                      </div>
                      <div className="bg-rose-950/35 border border-rose-500/25 p-2 rounded-lg">
                        <span className="text-[9px] text-rose-400 block">FP (False Alarm)</span>
                        <strong className="text-white text-xs">{cm[0]?.[1] ?? 0}</strong>
                      </div>
                      <div className="bg-rose-950/35 border border-rose-500/25 p-2 rounded-lg">
                        <span className="text-[9px] text-rose-400 block">FN (Missed Attack)</span>
                        <strong className="text-white text-xs">{cm[1]?.[0] ?? 0}</strong>
                      </div>
                      <div className="bg-emerald-950/35 border border-emerald-500/25 p-2 rounded-lg">
                        <span className="text-[9px] text-emerald-400 block">TP (Detected Attack)</span>
                        <strong className="text-white text-xs">{cm[1]?.[1] ?? 0}</strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Training metadata */}
                <div className="border-t border-slate-800/80 pt-3 text-[11px] text-slate-400 space-y-1.5">
                  <div className="flex justify-between">
                    <span>Training Samples</span>
                    <span className="font-mono text-slate-200">
                      {m.training_samples.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Testing Samples</span>
                    <span className="font-mono text-slate-200">
                      {m.testing_samples.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Training Duration</span>
                    <span className="font-mono text-slate-200">{m.training_time_seconds}s</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Trained On</span>
                    <span className="text-cyan-400 font-mono truncate max-w-[140px]">
                      {m.dataset_name || 'sample_nsl_kdd'}
                    </span>
                  </div>
                </div>

                {/* Action */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => handleTrainSingle(m.algorithm, m.display_name)}
                    disabled={trainingAlgo === m.algorithm || training || datasets.length === 0}
                    className="flex-1 py-2 rounded-lg text-xs font-semibold bg-[#090d16] border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                    title="Retrain only this model"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        trainingAlgo === m.algorithm ? 'animate-spin text-cyan-400' : ''
                      }`}
                    />
                    <span>{trainingAlgo === m.algorithm ? 'Training...' : 'Retrain'}</span>
                  </button>
                  <button
                    onClick={() => handleActivate(m.id, m.display_name)}
                    disabled={m.is_active}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                      m.is_active
                        ? 'bg-slate-800/90 text-cyan-300 border border-cyan-500/25 cursor-default'
                        : 'bg-blue-600/20 border border-blue-500/30 text-blue-200 hover:bg-cyan-600 hover:text-white hover:border-cyan-500'
                    }`}
                  >
                    {m.is_active ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-cyan-400" />
                        <span>Active</span>
                      </>
                    ) : (
                      <span>Set Active</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Model Benchmark Comparison Bar Chart */}
      <div className="soc-card rounded-xl p-5">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-white tracking-tight">
            Algorithm Benchmark Comparison
          </h3>
          <p className="text-xs text-slate-400">
            Side-by-side performance across Accuracy, Precision, Recall, and F1 metrics (%)
          </p>
        </div>

        <div className="h-72 w-full">
          {loading ? (
            <ChartSkeleton heightClass="h-72" />
          ) : comparisonData.length === 0 ? (
            <EmptyState
              compact
              icon={BrainCircuit}
              title="No benchmark data available"
              description="Train models to compare classification performance side-by-side."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#475569"
                  tick={{ fontSize: 12, fill: '#cbd5e1' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#475569"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(148, 163, 184, 0.06)' }} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                <Bar dataKey="Accuracy" fill="#3b82f6" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Precision" fill="#06b6d4" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Recall" fill="#8b5cf6" radius={[5, 5, 0, 0]} />
                <Bar dataKey="F1 Score" fill="#10b981" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Evaluation Disclaimer */}
      <div className="soc-card rounded-xl p-4 text-xs text-slate-400 flex items-start gap-3">
        <Info className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-slate-200">Notice on Machine Learning Metrics</p>
          <p className="leading-relaxed">
            All classification metrics above are computed using an 80/20 train/test stratified split on the training dataset.
            These metrics reflect evaluation on held-out test records and depend on production traffic distribution.
          </p>
        </div>
      </div>
    </div>
  );
};
