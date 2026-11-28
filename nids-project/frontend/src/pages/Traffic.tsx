import React, { useState, useEffect } from 'react';
import {
  Activity,
  Upload,
  Play,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  FileSpreadsheet,
  RefreshCw,
} from 'lucide-react';
import { trafficApi, modelsApi } from '../services/api';
import { Badge } from '../components/common/Badge';
import { TableSkeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { useToast } from '../components/common/Toast';
import { TrafficRecord, TrafficRecordDetail, MLModel } from '../types';

export const Traffic: React.FC = () => {
  const [records, setRecords] = useState<TrafficRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [protocol, setProtocol] = useState<string>('');
  const [prediction, setPrediction] = useState<string>('');
  const [dataSource, setDataSource] = useState<string>('');

  // Modals & Drawers
  const [uploadModalOpen, setUploadModalOpen] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [models, setModels] = useState<MLModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('random_forest');
  const [analyzingRecordId, setAnalyzingRecordId] = useState<number | null>(null);

  // Record details drawer
  const [detailRecord, setDetailRecord] = useState<TrafficRecordDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const toast = useToast();

  const fetchTraffic = async () => {
    setLoading(true);
    try {
      const res = await trafficApi.list({
        page,
        page_size: pageSize,
        search: search || undefined,
        protocol: protocol || undefined,
        prediction: prediction || undefined,
        data_source: dataSource || undefined,
      });
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e: any) {
      toast.error('Failed to load traffic records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTraffic();
  }, [page, pageSize, protocol, prediction, dataSource]);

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

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchTraffic();
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    try {
      const res = await trafficApi.upload(selectedFile);
      toast.success(res.message);
      setUploadModalOpen(false);
      setSelectedFile(null);
      fetchTraffic();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to upload CSV file');
    } finally {
      setUploading(false);
    }
  };

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await trafficApi.analyze({
        analyze_all_unprocessed: true,
        model_name: selectedModel,
      });
      toast.success(
        `Analyzed ${res.total_analyzed} records: ${res.normal_count} normal, ${res.attack_count} attacks, ${res.alerts_generated} alerts created.`
      );
      fetchTraffic();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Analysis failed. Ensure a model is trained first.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeSingle = async (id: number) => {
    setAnalyzingRecordId(id);
    try {
      const res = await trafficApi.analyzeSingle(id, selectedModel);
      toast.success(res.message);
      fetchTraffic();
      if (detailRecord && detailRecord.id === id) {
        const detail = await trafficApi.get(id);
        setDetailRecord(detail);
      }
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to analyze record');
    } finally {
      setAnalyzingRecordId(null);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setProtocol('');
    setPrediction('');
    setDataSource('');
    setPage(1);
    trafficApi.list({ page: 1, page_size: pageSize }).then((res) => {
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    });
  };

  const handleViewDetail = async (id: number) => {
    setLoadingDetail(true);
    try {
      const detail = await trafficApi.get(id);
      setDetailRecord(detail);
    } catch (e) {
      toast.error('Failed to load record details');
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/70 pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Network Traffic Telemetry
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Inspect, filter, and run ML intrusion detection across captured packet flows
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setUploadModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#0e1422] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/40 hover:bg-slate-800/80 hover:text-white transition-all"
          >
            <Upload className="h-3.5 w-3.5 text-cyan-400" />
            <span>Upload Traffic CSV</span>
          </button>

          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="rounded-lg border border-slate-700/80 bg-[#0e1422] px-3 py-2 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            title="Select detection model"
          >
            {models.map((m) => (
              <option key={m.id} value={m.name}>
                Model: {m.display_name}
              </option>
            ))}
          </select>

          <button
            onClick={handleRunAnalysis}
            disabled={analyzing}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 hover:from-blue-500 hover:to-cyan-500 transition-all disabled:opacity-50"
          >
            <Play className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
            <span>{analyzing ? 'Running Detection...' : 'Run Detection Engine'}</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="soc-card rounded-xl p-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search IP, protocol, service..."
              className="w-full rounded-lg border border-slate-800 bg-[#070b13] py-2 pl-9 pr-3 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono"
            />
          </div>

          <select
            value={protocol}
            onChange={(e) => {
              setProtocol(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-800 bg-[#070b13] px-3 py-2 text-xs text-slate-300 focus:border-cyan-500 focus:outline-none"
          >
            <option value="">All Protocols</option>
            <option value="tcp">TCP</option>
            <option value="udp">UDP</option>
            <option value="icmp">ICMP</option>
          </select>

          <select
            value={prediction}
            onChange={(e) => {
              setPrediction(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-800 bg-[#070b13] px-3 py-2 text-xs text-slate-300 focus:border-cyan-500 focus:outline-none"
          >
            <option value="">All Classifications</option>
            <option value="normal">Normal</option>
            <option value="attack">Attack</option>
          </select>

          <select
            value={dataSource}
            onChange={(e) => {
              setDataSource(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-800 bg-[#070b13] px-3 py-2 text-xs text-slate-300 focus:border-cyan-500 focus:outline-none"
          >
            <option value="">All Data Sources</option>
            <option value="csv_import">CSV Import</option>
            <option value="sample">Synthetic Sample</option>
            <option value="live_capture">Live Capture</option>
          </select>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
          >
            Apply Filter
          </button>

          {(search || protocol || prediction || dataSource) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-medium text-slate-400 hover:text-cyan-400 transition-colors"
            >
              Reset
            </button>
          )}
        </form>
      </div>

      {/* Traffic Table */}
      <div className="soc-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800/80 bg-[#090d16] text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              <tr>
                <th className="py-3.5 px-4">ID</th>
                <th className="py-3.5 px-4">Timestamp</th>
                <th className="py-3.5 px-4">Source IP : Port</th>
                <th className="py-3.5 px-4">Destination IP : Port</th>
                <th className="py-3.5 px-4">Protocol</th>
                <th className="py-3.5 px-4">Service</th>
                <th className="py-3.5 px-4">Bytes (Src / Dst)</th>
                <th className="py-3.5 px-4">Classification</th>
                <th className="py-3.5 px-4">Confidence</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <TableSkeleton rows={8} cols={10} />
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={10}>
                    <EmptyState
                      icon={Activity}
                      title="No traffic records found"
                      description="No packet flows match your current filters. Upload a CSV or clear active filters."
                      action={
                        (search || protocol || prediction || dataSource) ? (
                          <button
                            onClick={handleResetFilters}
                            className="rounded-lg border border-slate-700 bg-[#090d16] px-3.5 py-1.5 text-xs font-semibold text-cyan-400 hover:border-cyan-500/40"
                          >
                            Reset Filters
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-800/35 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">#{rec.id}</td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px] whitespace-nowrap">
                      {rec.timestamp ? new Date(rec.timestamp).toLocaleTimeString() : 'N/A'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-200 whitespace-nowrap">
                      {rec.source_ip}
                      <span className="text-slate-500">:{rec.source_port}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-200 whitespace-nowrap">
                      {rec.destination_ip}
                      <span className="text-slate-500">:{rec.destination_port}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-cyan-300">
                        {rec.protocol}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">
                      {rec.service || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                      {rec.src_bytes.toLocaleString()} / {rec.dst_bytes.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      {rec.prediction === 'normal' ? (
                        <Badge variant="normal" size="sm">Normal</Badge>
                      ) : rec.prediction === 'attack' ? (
                        <Badge variant="attack" size="sm" pulse>
                          {rec.attack_category ? `Attack (${rec.attack_category})` : 'Attack'}
                        </Badge>
                      ) : (
                        <Badge variant="neutral" size="sm">Pending</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-300">
                      {rec.confidence != null ? `${(rec.confidence * 100).toFixed(1)}%` : '-'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleViewDetail(rec.id)}
                          disabled={loadingDetail}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-cyan-400 transition-colors"
                          title="Inspect Full Feature Vector"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleAnalyzeSingle(rec.id)}
                          disabled={analyzingRecordId === rec.id}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-emerald-400 disabled:opacity-50 transition-colors"
                          title="Classify Record with ML Model"
                        >
                          <Play
                            className={`h-3.5 w-3.5 ${
                              analyzingRecordId === rec.id ? 'animate-spin text-emerald-400' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-800/80 px-4 py-3 gap-3 bg-[#090d16]">
          <p className="text-xs text-slate-400">
            Showing <strong className="font-mono text-slate-200">{records.length}</strong> of{' '}
            <strong className="font-mono text-slate-200">{total.toLocaleString()}</strong> total records
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0e1422] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <span className="px-2 font-mono text-xs text-slate-400">
              Page {page} of {totalPages || 1}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0e1422] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* CSV Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0e1422] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Import Network Traffic CSV</h3>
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
                  id="traffic-file-input"
                />
                <label
                  htmlFor="traffic-file-input"
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  <Upload className="h-8 w-8 text-cyan-400" />
                  <span className="text-xs font-semibold text-slate-200">
                    {selectedFile ? selectedFile.name : 'Click to select CSV traffic file'}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Supports NSL-KDD format or standard traffic features (max 50MB)
                  </span>
                </label>
              </div>

              <div className="rounded-lg bg-[#090d16] border border-slate-800 p-3 text-[11px] text-slate-400 space-y-1">
                <p className="font-semibold text-slate-300">Schema Compatibility</p>
                <p>
                  Features such as duration, protocol, service, src_bytes, dst_bytes, serror_rate, and host counts are automatically mapped.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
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
                  <span>{uploading ? 'Processing CSV...' : 'Upload & Parse'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Detail Drawer */}
      {detailRecord && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="h-full w-full max-w-lg bg-[#0b101b] border-l border-slate-800 p-6 overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-white">Packet Record #{detailRecord.id}</h3>
                <p className="text-xs text-slate-400">Full 41-feature NSL-KDD vector telemetry</p>
              </div>
              <button
                onClick={() => setDetailRecord(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Prediction Banner */}
            <div
              className={`p-4 rounded-xl border ${
                detailRecord.prediction === 'attack'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase font-bold tracking-wider">Classification</span>
                <span className="font-mono text-sm font-bold">
                  {detailRecord.prediction?.toUpperCase() || 'UNCLASSIFIED'}
                </span>
              </div>
              {detailRecord.prediction === 'attack' && (
                <div className="mt-2 text-xs space-y-1">
                  <p>
                    <strong>Attack Category:</strong> {detailRecord.attack_category || 'Unknown'}
                  </p>
                  <p>
                    <strong>Confidence:</strong> {((detailRecord.confidence || 0) * 100).toFixed(1)}%
                  </p>
                  <p>
                    <strong>Model:</strong> {detailRecord.model_used}
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => handleAnalyzeSingle(detailRecord.id)}
              disabled={analyzingRecordId === detailRecord.id}
              className="w-full py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-xs font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50 transition-all shadow-lg shadow-cyan-500/15"
            >
              <Play
                className={`h-4 w-4 ${analyzingRecordId === detailRecord.id ? 'animate-spin' : ''}`}
              />
              <span>
                {analyzingRecordId === detailRecord.id
                  ? 'Evaluating Record...'
                  : `Classify Record with ${selectedModel}`}
              </span>
            </button>

            {/* Network Attributes Grid */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 mb-3">
                Connection Headers
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#0e1422] p-3 border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase">Source IP:Port</span>
                  <span className="font-mono text-slate-200 mt-0.5 block">
                    {detailRecord.source_ip}:{detailRecord.source_port}
                  </span>
                </div>
                <div className="rounded-lg bg-[#0e1422] p-3 border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase">Destination IP:Port</span>
                  <span className="font-mono text-slate-200 mt-0.5 block">
                    {detailRecord.destination_ip}:{detailRecord.destination_port}
                  </span>
                </div>
                <div className="rounded-lg bg-[#0e1422] p-3 border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase">Protocol / Service</span>
                  <span className="font-mono text-cyan-400 uppercase mt-0.5 block">
                    {detailRecord.protocol} / {detailRecord.service || 'unknown'}
                  </span>
                </div>
                <div className="rounded-lg bg-[#0e1422] p-3 border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase">TCP Flag</span>
                  <span className="font-mono text-slate-200 mt-0.5 block">
                    {detailRecord.flag || 'SF'}
                  </span>
                </div>
              </div>
            </div>

            {/* Deep Flow Features */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 mb-3">
                Deep Packet Inspection Features
              </h4>
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="flex justify-between bg-[#070b13] p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-slate-400">Duration:</span>
                  <span className="text-slate-200">{detailRecord.duration}s</span>
                </div>
                <div className="flex justify-between bg-[#070b13] p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-slate-400">Source Bytes:</span>
                  <span className="text-slate-200">{detailRecord.src_bytes}</span>
                </div>
                <div className="flex justify-between bg-[#070b13] p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-slate-400">Dest Bytes:</span>
                  <span className="text-slate-200">{detailRecord.dst_bytes}</span>
                </div>
                <div className="flex justify-between bg-[#070b13] p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-slate-400">SYN Error Rate:</span>
                  <span className="text-slate-200">{detailRecord.serror_rate}</span>
                </div>
                <div className="flex justify-between bg-[#070b13] p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-slate-400">Failed Logins:</span>
                  <span className="text-slate-200">{detailRecord.num_failed_logins || 0}</span>
                </div>
                <div className="flex justify-between bg-[#070b13] p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-slate-400">Root Shell:</span>
                  <span className="text-slate-200">{detailRecord.root_shell || 0}</span>
                </div>
                <div className="flex justify-between bg-[#070b13] p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-slate-400">Dst Host Count:</span>
                  <span className="text-slate-200">{detailRecord.dst_host_count || 0}</span>
                </div>
                <div className="flex justify-between bg-[#070b13] p-2.5 rounded-lg border border-slate-800/80">
                  <span className="text-slate-400">Data Source:</span>
                  <span className="text-cyan-400">{detailRecord.data_source}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
