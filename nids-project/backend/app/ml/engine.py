"""
NIDS - ML Training Engine

Trains Random Forest, Decision Tree, and Logistic Regression classifiers.
"""
import os
import json
import time
from datetime import datetime, timezone
from typing import Dict, List, Tuple, Optional

import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report
)
from sklearn.pipeline import Pipeline

from app.core.config import settings
from app.ml.preprocessing import (
    preprocess_dataset, preprocess_single_record,
    infer_attack_category, ATTACK_CATEGORY_MAP
)


ALGORITHM_MAP = {
    'random_forest': {
        'class': RandomForestClassifier,
        'display_name': 'Random Forest',
        'params': {'n_estimators': 100, 'max_depth': 20, 'random_state': 42, 'n_jobs': -1},
        'needs_scaling': False,
    },
    'decision_tree': {
        'class': DecisionTreeClassifier,
        'display_name': 'Decision Tree',
        'params': {'max_depth': 20, 'random_state': 42},
        'needs_scaling': False,
    },
    'logistic_regression': {
        'class': LogisticRegression,
        'display_name': 'Logistic Regression',
        'params': {'max_iter': 1000, 'random_state': 42, 'solver': 'lbfgs'},
        'needs_scaling': True,
    },
}


def train_model(
    X: pd.DataFrame,
    y: pd.Series,
    algorithm: str,
    test_size: float = 0.2,
) -> Dict:
    """
    Train a single model and return metrics + model object.
    
    IMPORTANT: Metrics are computed on the held-out test split and
    may not reflect real-world detection performance.
    """
    if algorithm not in ALGORITHM_MAP:
        raise ValueError(f"Unknown algorithm: {algorithm}. Supported: {list(ALGORITHM_MAP.keys())}")
    
    algo_info = ALGORITHM_MAP[algorithm]
    
    # Split data - stratified to maintain class balance
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=42, stratify=y
    )
    
    # Build pipeline
    steps = []
    if algo_info['needs_scaling']:
        steps.append(('scaler', StandardScaler()))
    steps.append(('classifier', algo_info['class'](**algo_info['params'])))
    
    pipeline = Pipeline(steps)
    
    # Train
    start_time = time.time()
    pipeline.fit(X_train, y_train)
    training_time = time.time() - start_time
    
    # Predict
    y_pred = pipeline.predict(X_test)
    
    # Probabilities (if supported)
    try:
        y_proba = pipeline.predict_proba(X_test)
    except Exception:
        y_proba = None
    
    # Metrics
    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, average='weighted', zero_division=0)
    rec = recall_score(y_test, y_pred, average='weighted', zero_division=0)
    f1 = f1_score(y_test, y_pred, average='weighted', zero_division=0)
    cm = confusion_matrix(y_test, y_pred).tolist()
    report = classification_report(y_test, y_pred, output_dict=True, zero_division=0)
    
    # Clean report for JSON serialization
    clean_report = {}
    for key, value in report.items():
        if isinstance(value, dict):
            clean_report[str(key)] = {k: round(float(v), 4) for k, v in value.items()}
        else:
            clean_report[str(key)] = round(float(value), 4)
    
    return {
        'pipeline': pipeline,
        'algorithm': algorithm,
        'display_name': algo_info['display_name'],
        'accuracy': round(acc, 4),
        'precision': round(prec, 4),
        'recall': round(rec, 4),
        'f1_score': round(f1, 4),
        'confusion_matrix': cm,
        'classification_report': clean_report,
        'training_samples': len(X_train),
        'testing_samples': len(X_test),
        'feature_count': X.shape[1],
        'training_time': round(training_time, 2),
        'feature_columns': X.columns.tolist(),
    }


def train_all_models(
    filepath: str,
    algorithms: List[str] = None,
) -> Tuple[List[Dict], Dict]:
    """
    Train all specified models on a dataset.
    
    Returns list of model results and preprocessing info.
    """
    if algorithms is None:
        algorithms = list(ALGORITHM_MAP.keys())
    
    # Load and preprocess
    df = pd.read_csv(filepath)
    X, y_binary, y_category, preprocess_info = preprocess_dataset(df)
    
    results = []
    for algo in algorithms:
        if algo not in ALGORITHM_MAP:
            continue
        try:
            result = train_model(X, y_binary, algo)
            # Save pipeline
            model_filename = f"{algo}_model.joblib"
            model_path = os.path.join(settings.MODELS_DIR, model_filename)
            joblib.dump(result['pipeline'], model_path)
            
            # Save metadata
            meta = {
                'feature_columns': result['feature_columns'],
                'encoding_info': preprocess_info.get('encoding_info', {}),
                'algorithm': algo,
            }
            meta_path = os.path.join(settings.MODELS_DIR, f"{algo}_meta.json")
            with open(meta_path, 'w') as f:
                json.dump(meta, f)
            
            result['file_path'] = model_path
            result['meta_path'] = meta_path
            results.append(result)
        except Exception as e:
            results.append({
                'algorithm': algo,
                'display_name': ALGORITHM_MAP[algo]['display_name'],
                'error': str(e),
                'status': 'failed',
            })
    
    return results, preprocess_info


def load_model(algorithm: str) -> Tuple[Pipeline, Dict]:
    """Load a trained model pipeline and its metadata."""
    model_path = os.path.join(settings.MODELS_DIR, f"{algorithm}_model.joblib")
    meta_path = os.path.join(settings.MODELS_DIR, f"{algorithm}_meta.json")
    
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model file not found: {model_path}")
    if not os.path.exists(meta_path):
        raise FileNotFoundError(f"Model metadata not found: {meta_path}")
    
    pipeline = joblib.load(model_path)
    with open(meta_path, 'r') as f:
        meta = json.load(f)
    
    return pipeline, meta


def predict_single(record: dict, algorithm: str = None) -> Dict:
    """
    Make a prediction for a single traffic record.
    """
    if algorithm is None:
        algorithm = 'random_forest'
    
    pipeline, meta = load_model(algorithm)
    feature_columns = meta['feature_columns']
    encoding_info = meta.get('encoding_info', {})
    
    X = preprocess_single_record(record, feature_columns, encoding_info)
    
    prediction = pipeline.predict(X)[0]
    
    # Get probability
    confidence = 0.0
    try:
        proba = pipeline.predict_proba(X)[0]
        confidence = float(max(proba))
    except Exception:
        confidence = 1.0 if prediction == 1 else 0.0
    
    pred_label = 'attack' if prediction == 1 else 'normal'
    
    attack_category = 'N/A'
    if pred_label == 'attack':
        orig = str(record.get('label', '')).strip().lower().rstrip('.')
        if orig and orig in ATTACK_CATEGORY_MAP and ATTACK_CATEGORY_MAP[orig] != 'normal':
            attack_category = ATTACK_CATEGORY_MAP[orig]
        else:
            attack_category = infer_attack_category(record)
    
    return {
        'prediction': pred_label,
        'confidence': round(confidence, 4),
        'model_used': algorithm,
        'attack_category': attack_category,
    }


def predict_batch(records: List[dict], algorithm: str = None) -> List[Dict]:
    """
    Make predictions for a batch of traffic records.
    """
    if algorithm is None:
        algorithm = 'random_forest'
    
    pipeline, meta = load_model(algorithm)
    feature_columns = meta['feature_columns']
    encoding_info = meta.get('encoding_info', {})
    
    results = []
    for record in records:
        try:
            X = preprocess_single_record(record, feature_columns, encoding_info)
            prediction = pipeline.predict(X)[0]
            
            confidence = 0.0
            try:
                proba = pipeline.predict_proba(X)[0]
                confidence = float(max(proba))
            except Exception:
                confidence = 1.0
            
            pred_label = 'attack' if prediction == 1 else 'normal'
            attack_category = 'N/A'
            if pred_label == 'attack':
                orig = str(record.get('label', '')).strip().lower().rstrip('.')
                if orig and orig in ATTACK_CATEGORY_MAP and ATTACK_CATEGORY_MAP[orig] != 'normal':
                    attack_category = ATTACK_CATEGORY_MAP[orig]
                else:
                    attack_category = infer_attack_category(record)
            
            results.append({
                'prediction': pred_label,
                'confidence': round(confidence, 4),
                'model_used': algorithm,
                'attack_category': attack_category,
            })
        except Exception as e:
            results.append({
                'prediction': 'error',
                'confidence': 0.0,
                'model_used': algorithm,
                'error': str(e),
            })
    
    return results


def get_available_models() -> List[str]:
    """List available trained model algorithms."""
    available = []
    for algo in ALGORITHM_MAP:
        model_path = os.path.join(settings.MODELS_DIR, f"{algo}_model.joblib")
        if os.path.exists(model_path):
            available.append(algo)
    return available
