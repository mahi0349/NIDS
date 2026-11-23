"""
NIDS - ML Models API routes
"""
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.core.config import settings
from app.models.user import User
from app.models.dataset import Dataset
from app.models.ml_model import MLModel
from app.models.traffic import TrafficRecord, DetectionResult
from app.models.alert import SecurityAlert
from app.models.audit_log import AuditLog
from app.ml.engine import train_all_models, predict_single, get_available_models, ALGORITHM_MAP
from app.schemas.schemas import (
    MLModelResponse, TrainRequest, PredictRequest, PredictResponse,
)

router = APIRouter(prefix="/api/models", tags=["ML Models"])


@router.get("")
def list_models(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    models = db.query(MLModel).order_by(MLModel.created_at.desc()).all()
    return [MLModelResponse.model_validate(m) for m in models]


@router.post("/train")
def train_models(
    request: TrainRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(Dataset.id == request.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if not dataset.file_path:
        raise HTTPException(status_code=400, detail="Dataset file path is missing")
    
    # Validate algorithms
    valid_algos = list(ALGORITHM_MAP.keys())
    for algo in request.algorithms:
        if algo not in valid_algos:
            raise HTTPException(status_code=400, detail=f"Invalid algorithm: {algo}. Valid: {valid_algos}")
    
    # Update dataset status
    dataset.training_status = "training"
    db.commit()
    
    try:
        results, preprocess_info = train_all_models(
            filepath=dataset.file_path,
            algorithms=request.algorithms,
        )
    except Exception as e:
        dataset.training_status = "failed"
        db.commit()
        raise HTTPException(status_code=500, detail=f"Training failed: {str(e)}")
    
    # Save model metadata to DB
    model_responses = []
    for result in results:
        if 'error' in result:
            model_responses.append({
                "algorithm": result['algorithm'],
                "display_name": result['display_name'],
                "status": "failed",
                "error": result['error'],
            })
            continue
        
        # Check if model already exists for this algorithm+dataset
        existing = db.query(MLModel).filter(
            MLModel.name == result['algorithm'],
            MLModel.dataset_id == dataset.id,
        ).first()
        
        if existing:
            existing.accuracy = result['accuracy']
            existing.precision_score = result['precision']
            existing.recall = result['recall']
            existing.f1_score = result['f1_score']
            existing.confusion_matrix = json.dumps(result['confusion_matrix'])
            existing.classification_report = json.dumps(result['classification_report'])
            existing.training_samples = result['training_samples']
            existing.testing_samples = result['testing_samples']
            existing.feature_count = result['feature_count']
            existing.training_time_seconds = result['training_time']
            existing.file_path = result['file_path']
            existing.status = "trained"
            existing.trained_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(existing)
            model_responses.append(MLModelResponse.model_validate(existing))
        else:
            ml_model = MLModel(
                name=result['algorithm'],
                display_name=result['display_name'],
                algorithm=result['algorithm'],
                dataset_id=dataset.id,
                dataset_name=dataset.name,
                accuracy=result['accuracy'],
                precision_score=result['precision'],
                recall=result['recall'],
                f1_score=result['f1_score'],
                confusion_matrix=json.dumps(result['confusion_matrix']),
                classification_report=json.dumps(result['classification_report']),
                training_samples=result['training_samples'],
                testing_samples=result['testing_samples'],
                feature_count=result['feature_count'],
                training_time_seconds=result['training_time'],
                file_path=result['file_path'],
                status="trained",
                trained_at=datetime.now(timezone.utc),
            )
            db.add(ml_model)
            db.commit()
            db.refresh(ml_model)
            model_responses.append(MLModelResponse.model_validate(ml_model))
    
    # Update dataset status
    dataset.training_status = "trained"
    dataset.status = "trained"
    db.commit()
    
    # Set first model as active if none active
    active_model = db.query(MLModel).filter(MLModel.is_active == True).first()
    if not active_model:
        first_trained = db.query(MLModel).filter(MLModel.status == "trained").first()
        if first_trained:
            first_trained.is_active = True
            db.commit()
    
    db.add(AuditLog(
        user_id=current_user.id, username=current_user.username,
        action="model_train", resource_type="ml_model",
        details=f"Trained {len(request.algorithms)} models on dataset {dataset.name}"
    ))
    db.commit()
    
    return {
        "message": f"Training complete for {len(results)} models",
        "models": model_responses,
        "note": "Model metrics are computed on the held-out test split and may not reflect real-world detection performance.",
    }


@router.get("/compare")
def compare_models(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    models = db.query(MLModel).filter(MLModel.status == "trained").all()
    if not models:
        return {"message": "No trained models to compare", "models": []}
    
    return {
        "models": [MLModelResponse.model_validate(m) for m in models],
        "note": "These metrics are from the evaluation test split and may not reflect real-world performance.",
    }


@router.post("/predict", response_model=PredictResponse)
def predict(
    request: PredictRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    available = get_available_models()
    if not available:
        raise HTTPException(status_code=400, detail="No trained models available")
    
    model_name = request.model_name or available[0]
    if model_name not in available:
        raise HTTPException(status_code=400, detail=f"Model not available. Available: {available}")
    
    try:
        result = predict_single(request.features, model_name)
        alert_id = None

        # When an attack is detected and save_alert is True, persist detection and create security alert
        if request.save_alert and result['prediction'] == 'attack':
            src_ip = str(request.features.get('source_ip', '192.168.1.105'))
            dst_ip = str(request.features.get('destination_ip', '10.0.0.1'))
            src_port = int(request.features.get('source_port', 49152) or 0)
            dst_port = int(request.features.get('destination_port', 80) or 0)
            protocol = str(request.features.get('protocol_type', request.features.get('protocol', 'tcp'))).upper()
            
            rec = TrafficRecord(
                timestamp=datetime.now(timezone.utc),
                source_ip=src_ip,
                destination_ip=dst_ip,
                source_port=src_port,
                destination_port=dst_port,
                protocol=protocol,
                duration=float(request.features.get('duration', 0.0) or 0.0),
                src_bytes=int(request.features.get('src_bytes', 0) or 0),
                dst_bytes=int(request.features.get('dst_bytes', 0) or 0),
                service=str(request.features.get('service', 'http')),
                flag=str(request.features.get('flag', 'SF')),
                count=int(request.features.get('count', 0) or 0),
                srv_count=int(request.features.get('srv_count', 0) or 0),
                serror_rate=float(request.features.get('serror_rate', 0.0) or 0.0),
                raw_features=json.dumps(request.features),
                data_source="live_console",
            )
            db.add(rec)
            db.flush()

            det = DetectionResult(
                traffic_record_id=rec.id,
                prediction="attack",
                attack_category=result['attack_category'],
                confidence=result['confidence'],
                model_used=model_name,
                predicted_at=datetime.now(timezone.utc),
            )
            db.add(det)

            conf = result['confidence']
            cat = result['attack_category']
            sev = 'critical' if cat in ['U2R', 'R2L'] or conf >= 0.95 else ('high' if conf >= 0.85 else ('medium' if conf >= 0.70 else 'low'))
            
            alert = SecurityAlert(
                timestamp=datetime.now(timezone.utc),
                source_ip=src_ip,
                destination_ip=dst_ip,
                source_port=src_port,
                destination_port=dst_port,
                protocol=protocol,
                attack_category=cat,
                severity=sev,
                confidence=conf,
                description=f"Console inference flagged {cat} attack: {model_name} classifier (confidence: {conf:.1%})",
                model_used=model_name,
                traffic_record_id=rec.id,
                status="new",
            )
            db.add(alert)
            db.commit()
            db.refresh(alert)
            alert_id = alert.id

        return PredictResponse(
            prediction=result['prediction'],
            attack_category=result['attack_category'],
            confidence=result['confidence'],
            model_used=result['model_used'],
            alert_id=alert_id,
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")


@router.get("/metrics")
def get_model_metrics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    models = db.query(MLModel).filter(MLModel.status == "trained").all()
    return {
        "models": [
            {
                "name": m.name,
                "display_name": m.display_name,
                "accuracy": m.accuracy,
                "precision": m.precision_score,
                "recall": m.recall,
                "f1_score": m.f1_score,
                "training_samples": m.training_samples,
                "testing_samples": m.testing_samples,
                "training_time": m.training_time_seconds,
                "dataset": m.dataset_name,
                "trained_at": m.trained_at.isoformat() if m.trained_at else None,
            }
            for m in models
        ],
        "note": "Metrics are computed on the held-out test split.",
    }


@router.patch("/{model_id}/activate")
def activate_model(
    model_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    model = db.query(MLModel).filter(MLModel.id == model_id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    if model.status != "trained":
        raise HTTPException(status_code=400, detail="Only trained models can be activated")
    
    # Deactivate all others
    db.query(MLModel).update({MLModel.is_active: False})
    model.is_active = True
    db.commit()
    
    return {"message": f"{model.display_name} is now the active model"}
