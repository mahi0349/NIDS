export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: 'admin' | 'analyst';
  is_active: boolean;
  created_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DashboardSummary {
  total_traffic: number;
  normal_traffic: number;
  attack_traffic: number;
  attack_percentage: number;
  critical_alerts: number;
  total_alerts: number;
  new_alerts: number;
  models_trained: number;
  datasets_loaded: number;
}

export interface TrafficTrend {
  date: string;
  total: number;
  normal: number;
  attack: number;
}

export interface AttackDistribution {
  category: string;
  count: number;
}

export interface SeverityDistribution {
  severity: string;
  count: number;
}

export interface TrafficRecord {
  id: number;
  timestamp: string;
  source_ip: string;
  destination_ip: string;
  source_port: number;
  destination_port: number;
  protocol: string;
  duration: number;
  src_bytes: number;
  dst_bytes: number;
  service: string;
  flag: string;
  prediction?: 'normal' | 'attack' | null;
  attack_category?: string | null;
  confidence?: number | null;
  model_used?: string | null;
  data_source: string;
}

export interface TrafficRecordDetail extends TrafficRecord {
  land?: number;
  wrong_fragment?: number;
  urgent?: number;
  hot?: number;
  num_failed_logins?: number;
  logged_in?: number;
  num_compromised?: number;
  root_shell?: number;
  su_attempted?: number;
  num_root?: number;
  count?: number;
  srv_count?: number;
  serror_rate?: number;
  dst_host_count?: number;
  dst_host_srv_count?: number;
  original_label?: string | null;
  raw_features?: Record<string, any>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SecurityAlert {
  id: number;
  timestamp: string;
  source_ip: string;
  destination_ip: string;
  source_port: number;
  destination_port: number;
  protocol: string;
  attack_category: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  confidence: number;
  description: string;
  status: 'new' | 'acknowledged' | 'resolved' | 'false_positive';
  model_used: string;
  traffic_record_id?: number | null;
  notes?: string;
  acknowledged_by?: string | null;
  resolved_by?: string | null;
  acknowledged_at?: string | null;
  resolved_at?: string | null;
  created_at?: string;
}

export interface MLModel {
  id: number;
  name: string;
  display_name: string;
  algorithm: string;
  accuracy: number;
  precision_score: number;
  recall: number;
  f1_score: number;
  confusion_matrix: string; // JSON string [[TN, FP], [FN, TP]]
  classification_report: string; // JSON string
  training_samples: number;
  testing_samples: number;
  feature_count: number;
  training_time_seconds: number;
  is_active: boolean;
  status: string;
  dataset_name: string;
  trained_at?: string;
  notes?: string;
}

export interface Dataset {
  id: number;
  name: string;
  filename: string;
  file_size: number;
  num_rows: number;
  num_columns: number;
  columns_info: string;
  column_types: string;
  missing_values: string;
  class_distribution: string;
  description: string;
  dataset_type: string;
  status: string;
  training_status: string;
  data_source: string;
  uploaded_at: string;
}

export interface PredictionResult {
  prediction: 'normal' | 'attack';
  attack_category: string;
  confidence: number;
  model_used: string;
  alert_id?: number | null;
}

export interface MonitoringStatus {
  is_running: boolean;
  packets_captured: number;
  start_time?: string | null;
  message: string;
}
