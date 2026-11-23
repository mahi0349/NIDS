import axios from 'axios';
import {
  AuthResponse,
  DashboardSummary,
  TrafficTrend,
  AttackDistribution,
  SeverityDistribution,
  TrafficRecord,
  TrafficRecordDetail,
  PaginatedResponse,
  SecurityAlert,
  MLModel,
  Dataset,
  PredictionResult,
  MonitoringStatus,
  User,
} from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nids_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor to handle session expiration / 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't redirect if we're already on login page
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('nids_token');
        localStorage.removeItem('nids_user');
        window.location.href = '/login?expired=1';
      }
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authApi = {
  login: async (username: string, password: string): Promise<AuthResponse> => {
    const res = await api.post('/auth/login', { username, password });
    return res.data;
  },
  register: async (data: { username: string; email: string; password: string; full_name?: string }): Promise<User> => {
    const res = await api.post('/auth/register', data);
    return res.data;
  },
  getMe: async (): Promise<User> => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('nids_token');
      localStorage.removeItem('nids_user');
    }
  },
  updateProfile: async (data: { full_name?: string; email?: string }): Promise<User> => {
    const res = await api.put('/auth/profile', data);
    return res.data;
  },
  changePassword: async (current_password: string, new_password: string) => {
    const res = await api.post('/auth/change-password', { current_password, new_password });
    return res.data;
  },
};

// Dashboard APIs
export const dashboardApi = {
  getSummary: async (): Promise<DashboardSummary> => {
    const res = await api.get('/dashboard/summary');
    return res.data;
  },
  getTrafficTrends: async (days: number = 30): Promise<TrafficTrend[]> => {
    const res = await api.get(`/dashboard/traffic-trends?days=${days}`);
    return res.data;
  },
  getAttackDistribution: async (): Promise<AttackDistribution[]> => {
    const res = await api.get('/dashboard/attack-distribution');
    return res.data;
  },
  getSeverityDistribution: async (): Promise<SeverityDistribution[]> => {
    const res = await api.get('/dashboard/severity-distribution');
    return res.data;
  },
  getRecentAlerts: async (limit: number = 5): Promise<SecurityAlert[]> => {
    const res = await api.get(`/dashboard/recent-alerts?limit=${limit}`);
    return res.data;
  },
  getRecentTraffic: async (limit: number = 5): Promise<TrafficRecord[]> => {
    const res = await api.get(`/dashboard/recent-traffic?limit=${limit}`);
    return res.data;
  },
};

// Traffic APIs
export const trafficApi = {
  list: async (params: {
    page?: number;
    page_size?: number;
    search?: string;
    protocol?: string;
    prediction?: string;
    source_ip?: string;
    destination_ip?: string;
    data_source?: string;
  }): Promise<PaginatedResponse<TrafficRecord>> => {
    const res = await api.get('/traffic', { params });
    return res.data;
  },
  get: async (id: number): Promise<TrafficRecordDetail> => {
    const res = await api.get(`/traffic/${id}`);
    return res.data;
  },
  upload: async (file: File): Promise<{ message: string; records_imported: number; errors: string[] }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/traffic/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  analyze: async (data: {
    record_ids?: number[];
    model_name?: string;
    analyze_all_unprocessed?: boolean;
  }) => {
    const res = await api.post('/traffic/analyze', data);
    return res.data;
  },
  analyzeSingle: async (id: number, model_name?: string) => {
    const res = await api.post(`/traffic/${id}/analyze`, null, { params: { model_name } });
    return res.data;
  },
};

// Alerts APIs
export const alertsApi = {
  list: async (params: {
    page?: number;
    page_size?: number;
    search?: string;
    severity?: string;
    status?: string;
    attack_category?: string;
  }): Promise<PaginatedResponse<SecurityAlert>> => {
    const res = await api.get('/alerts', { params });
    return res.data;
  },
  get: async (id: number): Promise<SecurityAlert> => {
    const res = await api.get(`/alerts/${id}`);
    return res.data;
  },
  update: async (id: number, data: { status?: string; notes?: string }): Promise<SecurityAlert> => {
    const res = await api.patch(`/alerts/${id}`, data);
    return res.data;
  },
  addNote: async (id: number, note: string): Promise<SecurityAlert> => {
    const res = await api.post(`/alerts/${id}/notes`, { note });
    return res.data;
  },
};

// Models APIs
export const modelsApi = {
  list: async (): Promise<MLModel[]> => {
    const res = await api.get('/models');
    return res.data;
  },
  train: async (data: { dataset_id: number; algorithms: string[] }) => {
    const res = await api.post('/models/train', data);
    return res.data;
  },
  compare: async (): Promise<{ models: MLModel[]; note: string }> => {
    const res = await api.get('/models/compare');
    return res.data;
  },
  predict: async (data: { features: Record<string, any>; model_name?: string }): Promise<PredictionResult> => {
    const res = await api.post('/models/predict', data);
    return res.data;
  },
  activate: async (modelId: number) => {
    const res = await api.patch(`/models/${modelId}/activate`);
    return res.data;
  },
};

// Datasets APIs
export const datasetsApi = {
  list: async (): Promise<Dataset[]> => {
    const res = await api.get('/datasets');
    return res.data;
  },
  get: async (id: number): Promise<{ dataset: Dataset; preview: any[] }> => {
    const res = await api.get(`/datasets/${id}`);
    return res.data;
  },
  upload: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/datasets/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  generateSample: async (num_records: number = 1000) => {
    const res = await api.post(`/datasets/generate-sample?num_records=${num_records}`);
    return res.data;
  },
};

// Reports APIs
export const reportsApi = {
  getSummary: async (days: number = 30) => {
    const res = await api.get(`/reports/summary?days=${days}`);
    return res.data;
  },
  exportTrafficUrl: () => {
    const token = localStorage.getItem('nids_token');
    return token ? `/api/reports/traffic/export?token=${token}` : '/api/reports/traffic/export';
  },
  exportAlertsUrl: () => {
    const token = localStorage.getItem('nids_token');
    return token ? `/api/reports/alerts/export?token=${token}` : '/api/reports/alerts/export';
  },
  downloadTrafficCsv: async () => {
    const res = await api.get('/reports/traffic/export', { responseType: 'blob' });
    const blob = new Blob([res.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    link.setAttribute('download', `traffic_export_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  downloadAlertsCsv: async () => {
    const res = await api.get('/reports/alerts/export', { responseType: 'blob' });
    const blob = new Blob([res.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    link.setAttribute('download', `alerts_export_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

// Monitoring APIs
export const monitoringApi = {
  getStatus: async (): Promise<MonitoringStatus> => {
    const res = await api.get('/monitoring/status');
    return res.data;
  },
  start: async () => {
    const res = await api.post('/monitoring/start');
    return res.data;
  },
  stop: async () => {
    const res = await api.post('/monitoring/stop');
    return res.data;
  },
};

export default api;
