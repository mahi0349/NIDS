"""
NIDS - ML Preprocessing Pipeline

Handles NSL-KDD dataset preprocessing with feature encoding and normalization.
"""
import json
import pandas as pd
import numpy as np
from typing import Tuple, Dict, List, Optional

# NSL-KDD column names (41 features + label + difficulty)
NSL_KDD_COLUMNS = [
    'duration', 'protocol_type', 'service', 'flag', 'src_bytes', 'dst_bytes',
    'land', 'wrong_fragment', 'urgent', 'hot', 'num_failed_logins', 'logged_in',
    'num_compromised', 'root_shell', 'su_attempted', 'num_root',
    'num_file_creations', 'num_shells', 'num_access_files', 'num_outbound_cmds',
    'is_host_login', 'is_guest_login', 'count', 'srv_count', 'serror_rate',
    'srv_serror_rate', 'rerror_rate', 'srv_rerror_rate', 'same_srv_rate',
    'diff_srv_rate', 'srv_diff_host_rate', 'dst_host_count', 'dst_host_srv_count',
    'dst_host_same_srv_rate', 'dst_host_diff_srv_rate',
    'dst_host_same_src_port_rate', 'dst_host_srv_diff_host_rate',
    'dst_host_serror_rate', 'dst_host_srv_serror_rate', 'dst_host_rerror_rate',
    'dst_host_srv_rerror_rate', 'label', 'difficulty_level'
]

# Attack type to category mapping for NSL-KDD
ATTACK_CATEGORY_MAP = {
    'normal': 'normal',
    # DoS
    'back': 'DoS', 'land': 'DoS', 'neptune': 'DoS', 'pod': 'DoS',
    'smurf': 'DoS', 'teardrop': 'DoS', 'apache2': 'DoS', 'udpstorm': 'DoS',
    'processtable': 'DoS', 'worm': 'DoS', 'mailbomb': 'DoS',
    # Probe
    'ipsweep': 'Probe', 'nmap': 'Probe', 'portsweep': 'Probe',
    'satan': 'Probe', 'mscan': 'Probe', 'saint': 'Probe',
    # R2L
    'ftp_write': 'R2L', 'guess_passwd': 'R2L', 'imap': 'R2L',
    'multihop': 'R2L', 'phf': 'R2L', 'spy': 'R2L', 'warezclient': 'R2L',
    'warezmaster': 'R2L', 'snmpgetattack': 'R2L', 'named': 'R2L',
    'xlock': 'R2L', 'xsnoop': 'R2L', 'sendmail': 'R2L',
    'httptunnel': 'R2L', 'snmpguess': 'R2L',
    # U2R
    'buffer_overflow': 'U2R', 'loadmodule': 'U2R', 'perl': 'U2R',
    'rootkit': 'U2R', 'xterm': 'U2R', 'ps': 'U2R',
    'sqlattack': 'U2R',
}

# Categorical columns in NSL-KDD
CATEGORICAL_COLS = ['protocol_type', 'service', 'flag']

# Binary classification label
BINARY_LABEL = 'is_attack'

# Multi-class label
MULTI_LABEL = 'attack_category'


def infer_attack_category(features: dict) -> str:
    """
    Infer attack category (DoS, Probe, R2L, U2R) from connection features
    when no ground-truth label is present.
    """
    # 1. Check for U2R (User to Root) privilege escalation
    root_shell = int(features.get('root_shell', 0) or 0)
    su_attempted = int(features.get('su_attempted', 0) or 0)
    num_root = int(features.get('num_root', 0) or 0)
    num_file_creations = int(features.get('num_file_creations', 0) or 0)
    if root_shell > 0 or su_attempted > 0 or num_root > 0 or num_file_creations > 0:
        return 'U2R'

    # 2. Check for R2L (Remote to Local) brute-force / unauthorized access
    num_failed_logins = int(features.get('num_failed_logins', 0) or 0)
    hot = int(features.get('hot', 0) or 0)
    service = str(features.get('service', '')).lower()
    logged_in = int(features.get('logged_in', 0) or 0)
    if num_failed_logins > 0 or hot > 1:
        return 'R2L'
    if service in ['ftp', 'ftp_data', 'telnet', 'imap', 'pop_3', 'smtp'] and logged_in == 0:
        src_bytes = int(features.get('src_bytes', 0) or 0)
        if 0 < src_bytes < 1000:
            return 'R2L'

    # 3. Check for Probe (Network reconnaissance / port scanning)
    diff_srv_rate = float(features.get('diff_srv_rate', 0.0) or 0.0)
    dst_host_diff_srv_rate = float(features.get('dst_host_diff_srv_rate', 0.0) or 0.0)
    dst_host_same_src_port_rate = float(features.get('dst_host_same_src_port_rate', 0.0) or 0.0)
    flag = str(features.get('flag', '')).upper()
    if diff_srv_rate >= 0.35 or dst_host_diff_srv_rate >= 0.35 or flag in ['REJ', 'RSTO', 'SH'] or dst_host_same_src_port_rate >= 0.6:
        return 'Probe'

    # 4. Check for DoS (Denial of Service)
    serror_rate = float(features.get('serror_rate', 0.0) or 0.0)
    srv_serror_rate = float(features.get('srv_serror_rate', 0.0) or 0.0)
    count = int(features.get('count', 0) or 0)
    src_bytes = int(features.get('src_bytes', 0) or 0)
    if serror_rate >= 0.25 or srv_serror_rate >= 0.25 or flag in ['S0', 'RSTR', 'RSTOS0'] or (count >= 50 and src_bytes == 0):
        return 'DoS'

    # Fallback heuristic
    if count >= 30:
        return 'DoS'
    if diff_srv_rate > 0.1:
        return 'Probe'
    return 'DoS'


def load_nsl_kdd(filepath: str, has_header: bool = True) -> pd.DataFrame:
    """Load an NSL-KDD format CSV file."""
    try:
        df = pd.read_csv(filepath)
        # If columns don't match, try without header
        if len(df.columns) >= 42 and not has_header:
            df = pd.read_csv(filepath, header=None)
            if len(df.columns) == 43:
                df.columns = NSL_KDD_COLUMNS
            elif len(df.columns) == 42:
                df.columns = NSL_KDD_COLUMNS[:-1]  # No difficulty
        return df
    except Exception as e:
        raise ValueError(f"Failed to load dataset: {e}")


def detect_dataset_format(df: pd.DataFrame) -> str:
    """Detect dataset format based on columns."""
    cols = set(c.lower().strip() for c in df.columns)
    nsl_kdd_key_cols = {'protocol_type', 'service', 'flag', 'src_bytes', 'dst_bytes'}
    if nsl_kdd_key_cols.issubset(cols):
        return "nsl-kdd"
    if 'label' in cols and 'duration' in cols:
        return "nsl-kdd"
    return "custom"


def preprocess_dataset(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series, pd.Series, Dict]:
    """
    Preprocess dataset for ML training.
    
    Returns:
        X: Feature DataFrame
        y_binary: Binary labels (0=normal, 1=attack)
        y_category: Attack category labels
        info: Preprocessing metadata
    """
    df = df.copy()
    info = {}
    
    # Find label column
    label_col = None
    for col in ['label', 'class', 'attack_type', 'Label', 'Class']:
        if col in df.columns:
            label_col = col
            break
    
    if label_col is None:
        raise ValueError("Could not find label column. Expected: 'label', 'class', or 'attack_type'")
    
    # Clean labels
    df[label_col] = df[label_col].astype(str).str.strip().str.lower()
    # Remove trailing dots (common in NSL-KDD)
    df[label_col] = df[label_col].str.rstrip('.')
    
    # Map to attack categories
    df[MULTI_LABEL] = df[label_col].map(
        lambda x: ATTACK_CATEGORY_MAP.get(x, 'unknown_attack')
    )
    
    # Binary classification
    df[BINARY_LABEL] = (df[MULTI_LABEL] != 'normal').astype(int)
    
    info['class_distribution'] = df[MULTI_LABEL].value_counts().to_dict()
    info['binary_distribution'] = df[BINARY_LABEL].value_counts().to_dict()
    
    # Remove difficulty_level if present
    if 'difficulty_level' in df.columns:
        df = df.drop(columns=['difficulty_level'])
    
    # Drop label columns from features
    drop_cols = [label_col, BINARY_LABEL, MULTI_LABEL]
    drop_cols = [c for c in drop_cols if c in df.columns]
    
    y_binary = df[BINARY_LABEL].copy()
    y_category = df[MULTI_LABEL].copy()
    
    X = df.drop(columns=drop_cols, errors='ignore')
    
    # Handle missing values
    missing_before = X.isnull().sum().sum()
    info['missing_values_before'] = int(missing_before)
    
    # Fill numeric missing values with median
    numeric_cols = X.select_dtypes(include=[np.number]).columns
    for col in numeric_cols:
        if X[col].isnull().any():
            X[col] = X[col].fillna(X[col].median())
    
    # Identify categorical columns present
    cat_cols_present = [c for c in CATEGORICAL_COLS if c in X.columns]
    
    # One-hot encode categorical columns
    encoding_info = {}
    if cat_cols_present:
        for col in cat_cols_present:
            X[col] = X[col].astype(str).str.strip().str.lower()
            encoding_info[col] = X[col].unique().tolist()
        X = pd.get_dummies(X, columns=cat_cols_present, drop_first=False, dtype=int)
    
    info['categorical_encoded'] = cat_cols_present
    info['encoding_info'] = encoding_info
    info['feature_columns'] = X.columns.tolist()
    info['num_features'] = len(X.columns)
    
    # Ensure all values are numeric
    for col in X.columns:
        X[col] = pd.to_numeric(X[col], errors='coerce').fillna(0)
    
    return X, y_binary, y_category, info


def preprocess_single_record(record: dict, feature_columns: list, encoding_info: dict) -> pd.DataFrame:
    """
    Preprocess a single record for prediction using the same encoding as training.
    """
    df = pd.DataFrame([record])
    
    # Identify categorical columns present
    cat_cols_present = [c for c in CATEGORICAL_COLS if c in df.columns]
    
    if cat_cols_present:
        for col in cat_cols_present:
            df[col] = df[col].astype(str).str.strip().str.lower()
        df = pd.get_dummies(df, columns=cat_cols_present, drop_first=False, dtype=int)
    
    # Align columns with training data
    for col in feature_columns:
        if col not in df.columns:
            df[col] = 0
    
    # Keep only training columns in correct order
    df = df[feature_columns]
    
    # Ensure numeric
    for col in df.columns:
        df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)
    
    return df


def get_dataset_info(filepath: str) -> Dict:
    """Get basic info about a dataset file."""
    try:
        df = pd.read_csv(filepath, nrows=5)
        full_df = pd.read_csv(filepath)
        
        columns = full_df.columns.tolist()
        col_types = {col: str(full_df[col].dtype) for col in columns}
        missing = {col: int(full_df[col].isnull().sum()) for col in columns}
        
        # Find label column
        label_col = None
        for col in ['label', 'class', 'attack_type', 'Label', 'Class']:
            if col in columns:
                label_col = col
                break
        
        class_dist = {}
        if label_col:
            class_dist = full_df[label_col].value_counts().to_dict()
            # Convert keys to strings for JSON serialization
            class_dist = {str(k): int(v) for k, v in class_dist.items()}
        
        return {
            'num_rows': len(full_df),
            'num_columns': len(columns),
            'columns': columns,
            'column_types': col_types,
            'missing_values': missing,
            'class_distribution': class_dist,
            'preview': full_df.head(10).to_dict(orient='records'),
        }
    except Exception as e:
        raise ValueError(f"Failed to analyze dataset: {e}")
