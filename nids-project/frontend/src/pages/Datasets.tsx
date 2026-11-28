import React, { useState, useEffect } from 'react';
import {
  Database,
  Upload,
  Sparkles,
  Eye,
  X,
  Play,
  RefreshCw,
  Info,
} from 'lucide-react';
import { datasetsApi, modelsApi } from '../services/api';
import { Badge } from '../components/common/Badge';
import { TableSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { useToast } from '../components/common/Toast';
import { Dataset } from '../types';

export const Datasets: React.FC = () => {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [uploadModalOpen, setUploadModalOpen] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [generating, setGenerating] = useState<boolean>(false);

  // Preview Drawer
  const [previewDataset, setPreviewDataset] = useState<Dataset | null>(null);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [loadingPreview, setLoadingPreview] = useState<boolean>(false);
  const [trainingDatasetId, setTrainingDatasetId] = useState<number | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const toast = useToast();

  const loadDatasets = async () => {
    setLoading(true);
    try {
      const data = await datasetsApi.list();
      setDatasets(data);
    } catch (e) {
      toast.error('Failed to load datasets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDatasets();
  }, []);

  const handleGenerateSample = async (numRecords: number = 1000) => {
    setGenerating(true);
    try {
      const res = await datasetsApi.generateSample(numRecords);
      toast.success(res.message);
      loadDatasets();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to generate sample dataset');
    } finally {
      setGenerating(false);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    try {
      const res = await datasetsApi.upload(selectedFile);
      toast.success(res.message);
      setUploadModalOpen(false);
      setSelectedFile(null);
      loadDatasets();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to upload dataset');
    } finally {
      setUploading(false);
    }
  };

  const handleOpenPreview = async (dataset: Dataset) => {
    setPreviewDataset(dataset);
    setLoadingPreview(true);
    try {
      const res = await datasetsApi.get(dataset.id);
      setPreviewRows(res.preview);
    } catch (e) {
      toast.error('Failed to load dataset preview');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleTrainDataset = async (datasetId: number, datasetName: string) => {
    setTrainingDatasetId(datasetId);
    try {
      const res = await modelsApi.train({
        dataset_id: datasetId,
        algorithms: ['random_forest', 'decision_tree', 'logistic_regression'],
      });
      toast.success(`Trained models on ${datasetName}: ${res.message}`);
      loadDatasets();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Training on dataset failed');
    } finally {
      setTrainingDatasetId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/70 pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Dataset Management
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Manage intrusion detection benchmark datasets, inspect schemas, and launch ML training runs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => handleGenerateSample(1000)}
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition-all disabled:opacity-50"
          >
            <Sparkles className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Generating...' : 'Generate 1,000 Sample Records'}</span>
          </button>

          <button
            onClick={() => setUploadModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-500 transition-all"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Benchmark CSV</span>
          </button>
        </div>
      </div>

      {/* Dataset List Table */}
      <div className="soc-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800/80 bg-[#090d16] text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              <tr>
                <th className="py-3.5 px-4">Dataset Name</th>
                <th className="py-3.5 px-4">Type / Format</th>
                <th className="py-3.5 px-4">Records</th>
                <th className="py-3.5 px-4">Features</th>
                <th className="py-3.5 px-4">File Size</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Training Status</th>
                <th className="py-3.5 px-4">Uploaded</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <TableSkeleton rows={5} cols={9} />
              ) : datasets.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon={Database}
                      title="No datasets available"
                      description="Generate a synthetic NSL-KDD sample dataset or upload your own CSV benchmark file."
                      action={
                        <button
                          onClick={() => handleGenerateSample(1000)}
                          disabled={generating}
                          className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                        >
                          Generate 1,000 Sample Records
                        </button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                datasets.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-800/35 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-white">
                      <div className="flex items-center gap-2.5">
                        <Database className="h-4 w-4 text-cyan-400 shrink-0" />
                        <span>{d.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 uppercase font-mono text-[11px] text-slate-300">
                      {d.dataset_type}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-200">
                      {d.num_rows.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      {d.num_columns} cols
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400 text-[11px]">
                      {(d.file_size / (1024 * 1024)).toFixed(2)} MB
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-mono font-semibold ${
                          d.data_source === 'sample'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                            : 'bg-blue-500/15 text-blue-300 border border-blue-500/25'
                        }`}
                      >
                        {d.data_source === 'sample' ? 'SYNTHETIC SAMPLE' : 'USER UPLOAD'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={d.training_status === 'trained' ? 'normal' : 'neutral'} size="sm">
                        {d.training_status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400 text-[11px]">
                      {d.uploaded_at ? new Date(d.uploaded_at).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenPreview(d)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-cyan-400 transition-colors"
                          title="Inspect Dataset & Class Distribution"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleTrainDataset(d.id, d.name)}
                          disabled={trainingDatasetId === d.id}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600/20 border border-blue-500/30 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-blue-600/35 disabled:opacity-50 transition-colors"
                          title="Train ML models on this dataset"
                        >
                          <Play
                            className={`h-3 w-3 ${
                              trainingDatasetId === d.id ? 'animate-spin text-cyan-400' : ''
                            }`}
                          />
                          <span>{trainingDatasetId === d.id ? 'Training...' : 'Train Models'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dataset Documentation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="soc-card rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Info className="h-4 w-4 text-cyan-400" />
            <span>Public Intrusion Benchmark Resources</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            For academic and evaluation purposes, standard benchmark datasets can be obtained from public repositories:
          </p>
          <ul className="text-xs text-slate-400 space-y-2 list-disc list-inside leading-relaxed">
            <li>
              <strong className="text-slate-200">NSL-KDD Dataset:</strong> Improved version of the KDD&apos;99 dataset resolving redundant connection records.
            </li>
            <li>
              <strong className="text-slate-200">CIC-IDS2017:</strong> Realistic benign background traffic and modern attack scenarios.
            </li>
          </ul>
          <p className="text-[11px] text-slate-500">
            Tip: Subsets of 5,000–20,000 records are ideal for rapid local CPU training.
          </p>
        </div>

        <div className="soc-card rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span>Built-in Synthetic Dataset Engine</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Generate structured, synthetic NSL-KDD format records (including DoS, Probe, R2L, and U2R attack behaviors) for instant zero-setup evaluation.
          </p>
          <div className="rounded-xl bg-[#090d16] p-3.5 border border-slate-800 text-xs text-slate-400 space-y-1">
            <p className="font-semibold text-slate-200">Schema Integrity</p>
            <p className="leading-relaxed">
              Every generated record contains all 41 NSL-KDD features, allowing scikit-learn models to train and evaluate accurately without multi-gigabyte downloads.
            </p>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0e1422] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Upload Training Dataset</h3>
              </div>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="rounded-xl border-2 border-dashed border-slate-700 bg-[#070b13] p-6 text-center hover:border-cyan-500/50 transition-colors">
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="hidden"
                  id="dataset-file-input"
                />
                <label
                  htmlFor="dataset-file-input"
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  <Database className="h-8 w-8 text-cyan-400" />
                  <span className="text-xs font-semibold text-slate-200">
                    {selectedFile ? selectedFile.name : 'Choose CSV Dataset File'}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Expected columns: NSL-KDD standard 41 features + label (max 100MB)
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedFile || uploading}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 flex items-center gap-1.5"
                >
                  {uploading && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  <span>{uploading ? 'Analyzing Dataset...' : 'Upload & Preprocess'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dataset Preview Drawer */}
      {previewDataset && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="h-full w-full max-w-2xl bg-[#0b101b] border-l border-slate-800 p-6 overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-white">{previewDataset.name}</h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  {previewDataset.num_rows.toLocaleString()} rows &times; {previewDataset.num_columns} columns
                </p>
              </div>
              <button
                onClick={() => setPreviewDataset(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Class distribution cards */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 mb-3">
                Class Distribution
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {Object.entries(
                  (() => {
                    try {
                      return JSON.parse(previewDataset.class_distribution || '{}');
                    } catch {
                      return {};
                    }
                  })()
                ).map(([cls, cnt]: [string, any]) => (
                  <div key={cls} className="rounded-xl bg-[#0e1422] p-3 border border-slate-800">
                    <span className="text-[10px] uppercase text-slate-400 block font-semibold truncate">
                      {cls}
                    </span>
                    <span className="text-sm font-bold text-white font-mono mt-0.5 block">
                      {cnt.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Preview table */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 mb-3">
                Sample Record Previews (Top 10)
              </h4>
              {loadingPreview ? (
                <div className="border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full">
                    <tbody>
                      <TableSkeleton rows={5} cols={5} />
                    </tbody>
                  </table>
                </div>
              ) : previewRows.length === 0 ? (
                <p className="text-xs text-slate-500">No preview records available.</p>
              ) : (
                <div className="overflow-x-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-left text-[11px] font-mono">
                    <thead className="bg-[#090d16] text-[10px] text-slate-400 border-b border-slate-800">
                      <tr>
                        {Object.keys(previewRows[0] || {})
                          .slice(0, 7)
                          .map((col) => (
                            <th key={col} className="p-2.5 truncate">
                              {col}
                            </th>
                          ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 bg-[#0e1422]">
                      {previewRows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-800/40">
                          {Object.values(row)
                            .slice(0, 7)
                            .map((val: any, vidx) => (
                              <td key={vidx} className="p-2.5 text-slate-300 truncate max-w-[110px]">
                                {String(val)}
                              </td>
                            ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
