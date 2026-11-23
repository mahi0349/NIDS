"""
NIDS - Traffic Management API routes
"""
import os
import json
import csv
import io
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.core.config import settings
from app.models.user import User
from app.models.traffic import TrafficRecord, DetectionResult
from app.models.alert import SecurityAlert
from app.models.dataset import Dataset
from app.models.audit_log import AuditLog
from app.ml.engine import predict_single, predict_batch, get_available_models
from app.ml.preprocessing import ATTACK_CATEGORY_MAP, infer_attack_category
from app.schemas.schemas import (
    TrafficRecordResponse, TrafficUploadResponse,
    TrafficAnalyzeRequest, TrafficAnalyzeResponse,
)

router = APIRouter(prefix="/api/traffic", tags=["Traffic"])

MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB


def _determine_severity(confidence: float, attack_category: str) -> str:
    """Determine alert severity based on confidence and attack type."""
    if attack_category in ['U2R', 'R2L'] or confidence >= 0.95:
        return 'critical'
    elif confidence >= 0.85:
        return 'high'
    elif confidence >= 0.70:
        return 'medium'
    return 'low'


@router.post("/upload", response_model=TrafficUploadResponse)
async def upload_traffic(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted")
    
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 50MB)")
    
    try:
        text = contents.decode('utf-8')
    except UnicodeDecodeError:
        text = contents.decode('latin-1')
    
    reader = csv.DictReader(io.StringIO(text))
    rows = list(reader)
    
    if not rows:
        raise HTTPException(status_code=400, detail="CSV file is empty")
    
    errors = []
    imported = 0
    
    for i, raw_row in enumerate(rows):
        try:
            # Normalize keys to stripped lowercase
            row = {str(k).strip().lower(): v for k, v in raw_row.items() if k is not None}
            record = TrafficRecord(
                source_ip=row.get('source_ip', row.get('src_ip', '0.0.0.0')),
                destination_ip=row.get('destination_ip', row.get('dst_ip', '0.0.0.0')),
                source_port=int(row.get('source_port', row.get('src_port', 0)) or 0),
                destination_port=int(row.get('destination_port', row.get('dst_port', 0)) or 0),
                protocol=row.get('protocol_type', row.get('protocol', 'TCP')),
                duration=float(row.get('duration', 0) or 0),
                src_bytes=int(row.get('src_bytes', 0) or 0),
                dst_bytes=int(row.get('dst_bytes', 0) or 0),
                service=row.get('service', ''),
                flag=row.get('flag', ''),
                land=int(row.get('land', 0) or 0),
                wrong_fragment=int(row.get('wrong_fragment', 0) or 0),
                urgent=int(row.get('urgent', 0) or 0),
                hot=int(row.get('hot', 0) or 0),
                num_failed_logins=int(row.get('num_failed_logins', 0) or 0),
                logged_in=int(row.get('logged_in', 0) or 0),
                num_compromised=int(row.get('num_compromised', 0) or 0),
                root_shell=int(row.get('root_shell', 0) or 0),
                su_attempted=int(row.get('su_attempted', 0) or 0),
                num_root=int(row.get('num_root', 0) or 0),
                num_file_creations=int(row.get('num_file_creations', 0) or 0),
                num_shells=int(row.get('num_shells', 0) or 0),
                num_access_files=int(row.get('num_access_files', 0) or 0),
                count=int(row.get('count', 0) or 0),
                srv_count=int(row.get('srv_count', 0) or 0),
                serror_rate=float(row.get('serror_rate', 0) or 0),
                srv_serror_rate=float(row.get('srv_serror_rate', 0) or 0),
                rerror_rate=float(row.get('rerror_rate', 0) or 0),
                srv_rerror_rate=float(row.get('srv_rerror_rate', 0) or 0),
                same_srv_rate=float(row.get('same_srv_rate', 0) or 0),
                diff_srv_rate=float(row.get('diff_srv_rate', 0) or 0),
                dst_host_count=int(row.get('dst_host_count', 0) or 0),
                dst_host_srv_count=int(row.get('dst_host_srv_count', 0) or 0),
                dst_host_same_srv_rate=float(row.get('dst_host_same_srv_rate', 0) or 0),
                dst_host_diff_srv_rate=float(row.get('dst_host_diff_srv_rate', 0) or 0),
                dst_host_same_src_port_rate=float(row.get('dst_host_same_src_port_rate', 0) or 0),
                dst_host_serror_rate=float(row.get('dst_host_serror_rate', 0) or 0),
                dst_host_srv_serror_rate=float(row.get('dst_host_srv_serror_rate', 0) or 0),
                dst_host_rerror_rate=float(row.get('dst_host_rerror_rate', 0) or 0),
                dst_host_srv_rerror_rate=float(row.get('dst_host_srv_rerror_rate', 0) or 0),
                raw_features=json.dumps(row),
                data_source="csv_import",
                timestamp=datetime.now(timezone.utc),
            )
            db.add(record)
            imported += 1
        except Exception as e:
            errors.append(f"Row {i+1}: {str(e)}")
            if len(errors) > 20:
                errors.append("... (additional errors truncated)")
                break
    
    db.commit()
    
    db.add(AuditLog(
        user_id=current_user.id, username=current_user.username,
        action="traffic_upload", resource_type="traffic",
        details=f"Uploaded {imported} traffic records from {file.filename}"
    ))
    db.commit()
    
    return TrafficUploadResponse(
        message=f"Successfully imported {imported} records",
        records_imported=imported,
        errors=errors,
    )


@router.get("")
def list_traffic(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    search: Optional[str] = None,
    protocol: Optional[str] = None,
    prediction: Optional[str] = None,
    source_ip: Optional[str] = None,
    destination_ip: Optional[str] = None,
    data_source: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(TrafficRecord)
    
    if search:
        query = query.filter(
            or_(
                TrafficRecord.source_ip.contains(search),
                TrafficRecord.destination_ip.contains(search),
                TrafficRecord.protocol.contains(search),
                TrafficRecord.service.contains(search),
            )
        )
    if protocol:
        query = query.filter(TrafficRecord.protocol == protocol)
    if source_ip:
        query = query.filter(TrafficRecord.source_ip.contains(source_ip))
    if destination_ip:
        query = query.filter(TrafficRecord.destination_ip.contains(destination_ip))
    if data_source:
        query = query.filter(TrafficRecord.data_source == data_source)
    
    # Filter by prediction via join
    if prediction:
        query = query.join(
            DetectionResult, TrafficRecord.id == DetectionResult.traffic_record_id
        ).filter(DetectionResult.prediction == prediction)
    
    total = query.count()
    offset = (page - 1) * page_size
    records = query.order_by(TrafficRecord.timestamp.desc()).offset(offset).limit(page_size).all()
    
    items = []
    for rec in records:
        detection = db.query(DetectionResult).filter(
            DetectionResult.traffic_record_id == rec.id
        ).first()
        items.append({
            "id": rec.id,
            "timestamp": rec.timestamp.isoformat() if rec.timestamp else None,
            "source_ip": rec.source_ip,
            "destination_ip": rec.destination_ip,
            "source_port": rec.source_port,
            "destination_port": rec.destination_port,
            "protocol": rec.protocol,
            "duration": rec.duration,
            "src_bytes": rec.src_bytes,
            "dst_bytes": rec.dst_bytes,
            "service": rec.service,
            "flag": rec.flag,
            "prediction": detection.prediction if detection else None,
            "attack_category": detection.attack_category if detection else None,
            "confidence": detection.confidence if detection else None,
            "model_used": detection.model_used if detection else None,
            "data_source": rec.data_source,
        })
    
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0,
    }


@router.get("/{record_id}")
def get_traffic_record(
    record_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(TrafficRecord).filter(TrafficRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Traffic record not found")
    
    detection = db.query(DetectionResult).filter(
        DetectionResult.traffic_record_id == record.id
    ).first()
    
    raw = {}
    try:
        raw = json.loads(record.raw_features) if record.raw_features else {}
    except Exception:
        pass
    
    return {
        "id": record.id,
        "timestamp": record.timestamp.isoformat() if record.timestamp else None,
        "source_ip": record.source_ip,
        "destination_ip": record.destination_ip,
        "source_port": record.source_port,
        "destination_port": record.destination_port,
        "protocol": record.protocol,
        "duration": record.duration,
        "src_bytes": record.src_bytes,
        "dst_bytes": record.dst_bytes,
        "service": record.service,
        "flag": record.flag,
        "land": record.land,
        "wrong_fragment": record.wrong_fragment,
        "urgent": record.urgent,
        "hot": record.hot,
        "num_failed_logins": record.num_failed_logins,
        "logged_in": record.logged_in,
        "num_compromised": record.num_compromised,
        "root_shell": record.root_shell,
        "su_attempted": record.su_attempted,
        "num_root": record.num_root,
        "count": record.count,
        "srv_count": record.srv_count,
        "serror_rate": record.serror_rate,
        "dst_host_count": record.dst_host_count,
        "dst_host_srv_count": record.dst_host_srv_count,
        "prediction": detection.prediction if detection else None,
        "attack_category": detection.attack_category if detection else None,
        "confidence": detection.confidence if detection else None,
        "model_used": detection.model_used if detection else None,
        "original_label": detection.original_label if detection else None,
        "data_source": record.data_source,
        "raw_features": raw,
    }


@router.post("/analyze", response_model=TrafficAnalyzeResponse)
def analyze_traffic(
    request: TrafficAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    available = get_available_models()
    if not available:
        raise HTTPException(status_code=400, detail="No trained models available. Please train a model first.")
    
    model_name = request.model_name or (available[0] if available else 'random_forest')
    if model_name not in available:
        raise HTTPException(status_code=400, detail=f"Model '{model_name}' is not available. Available: {available}")
    
    # Get records to analyze
    if request.record_ids:
        records = db.query(TrafficRecord).filter(TrafficRecord.id.in_(request.record_ids)).all()
    elif request.analyze_all_unprocessed:
        # Get records without detection results
        subquery = db.query(DetectionResult.traffic_record_id)
        records = db.query(TrafficRecord).filter(
            ~TrafficRecord.id.in_(subquery)
        ).limit(5000).all()
    else:
        raise HTTPException(status_code=400, detail="Specify record_ids or set analyze_all_unprocessed=true")
    
    if not records:
        return TrafficAnalyzeResponse(message="No records to analyze", total_analyzed=0)
    
    normal_count = 0
    attack_count = 0
    alerts_generated = 0
    
    for rec in records:
        # Build feature dict from record
        features = {
            'duration': rec.duration,
            'protocol_type': rec.protocol,
            'service': rec.service,
            'flag': rec.flag,
            'src_bytes': rec.src_bytes,
            'dst_bytes': rec.dst_bytes,
            'land': rec.land,
            'wrong_fragment': rec.wrong_fragment,
            'urgent': rec.urgent,
            'hot': rec.hot,
            'num_failed_logins': rec.num_failed_logins,
            'logged_in': rec.logged_in,
            'num_compromised': rec.num_compromised,
            'root_shell': rec.root_shell,
            'su_attempted': rec.su_attempted,
            'num_root': rec.num_root,
            'num_file_creations': rec.num_file_creations,
            'num_shells': rec.num_shells,
            'num_access_files': rec.num_access_files,
            'num_outbound_cmds': 0,
            'is_host_login': 0,
            'is_guest_login': 0,
            'count': rec.count,
            'srv_count': rec.srv_count,
            'serror_rate': rec.serror_rate,
            'srv_serror_rate': rec.srv_serror_rate,
            'rerror_rate': rec.rerror_rate,
            'srv_rerror_rate': rec.srv_rerror_rate,
            'same_srv_rate': rec.same_srv_rate,
            'diff_srv_rate': rec.diff_srv_rate,
            'srv_diff_host_rate': 0,
            'dst_host_count': rec.dst_host_count,
            'dst_host_srv_count': rec.dst_host_srv_count,
            'dst_host_same_srv_rate': rec.dst_host_same_srv_rate,
            'dst_host_diff_srv_rate': rec.dst_host_diff_srv_rate,
            'dst_host_same_src_port_rate': rec.dst_host_same_src_port_rate,
            'dst_host_srv_diff_host_rate': 0,
            'dst_host_serror_rate': rec.dst_host_serror_rate,
            'dst_host_srv_serror_rate': rec.dst_host_srv_serror_rate,
            'dst_host_rerror_rate': rec.dst_host_rerror_rate,
            'dst_host_srv_rerror_rate': rec.dst_host_srv_rerror_rate,
        }
        
        try:
            result = predict_single(features, model_name)
            
            # Try to get original label from raw features
            original_label = None
            try:
                raw = json.loads(rec.raw_features) if rec.raw_features else {}
                original_label = raw.get('label')
                # Map original label to category
                if original_label:
                    original_label_clean = str(original_label).strip().lower().rstrip('.')
                    attack_cat = ATTACK_CATEGORY_MAP.get(original_label_clean, 'unknown')
                    if result['prediction'] == 'attack' and attack_cat != 'normal':
                        result['attack_category'] = attack_cat
            except Exception:
                pass
            
            if result['prediction'] == 'attack' and result.get('attack_category', 'unknown') in ('unknown', 'N/A'):
                result['attack_category'] = infer_attack_category(features)
            
            # Check if detection result already exists
            existing = db.query(DetectionResult).filter(
                DetectionResult.traffic_record_id == rec.id
            ).first()
            if existing:
                existing.prediction = result['prediction']
                existing.confidence = result['confidence']
                existing.model_used = result['model_used']
                existing.attack_category = result['attack_category']
                existing.predicted_at = datetime.now(timezone.utc)
                existing.original_label = original_label
            else:
                detection = DetectionResult(
                    traffic_record_id=rec.id,
                    prediction=result['prediction'],
                    attack_category=result['attack_category'],
                    confidence=result['confidence'],
                    model_used=result['model_used'],
                    original_label=original_label,
                )
                db.add(detection)
            
            if result['prediction'] == 'normal':
                normal_count += 1
            else:
                attack_count += 1
                severity = _determine_severity(result['confidence'], result['attack_category'])
                alert = SecurityAlert(
                    source_ip=rec.source_ip,
                    destination_ip=rec.destination_ip,
                    source_port=rec.source_port,
                    destination_port=rec.destination_port,
                    protocol=rec.protocol,
                    attack_category=result['attack_category'],
                    severity=severity,
                    confidence=result['confidence'],
                    description=f"Intrusion detected: {result['attack_category']} attack from {rec.source_ip} to {rec.destination_ip} (confidence: {result['confidence']:.1%})",
                    model_used=model_name,
                    traffic_record_id=rec.id,
                    status="new",
                )
                db.add(alert)
                alerts_generated += 1
        except Exception as e:
            # Skip records that fail prediction
            continue
    
    db.commit()
    
    db.add(AuditLog(
        user_id=current_user.id, username=current_user.username,
        action="traffic_analyze", resource_type="traffic",
        details=f"Analyzed {len(records)} records: {normal_count} normal, {attack_count} attacks, {alerts_generated} alerts"
    ))
    db.commit()
    
    return TrafficAnalyzeResponse(
        message=f"Analysis complete: {len(records)} records processed",
        total_analyzed=len(records),
        normal_count=normal_count,
        attack_count=attack_count,
        alerts_generated=alerts_generated,
    )


@router.post("/{record_id}/analyze")
def analyze_single_traffic_record(
    record_id: int,
    model_name: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Analyze a single traffic record on demand."""
    rec = db.query(TrafficRecord).filter(TrafficRecord.id == record_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Traffic record not found")
    
    available = get_available_models()
    if not available:
        raise HTTPException(status_code=400, detail="No trained models available. Train a model first.")
    
    chosen_model = model_name or available[0]
    if chosen_model not in available:
        raise HTTPException(status_code=400, detail=f"Model '{chosen_model}' not available. Available: {available}")
    
    features = {
        'duration': rec.duration,
        'protocol_type': rec.protocol,
        'service': rec.service,
        'flag': rec.flag,
        'src_bytes': rec.src_bytes,
        'dst_bytes': rec.dst_bytes,
        'land': rec.land,
        'wrong_fragment': rec.wrong_fragment,
        'urgent': rec.urgent,
        'hot': rec.hot,
        'num_failed_logins': rec.num_failed_logins,
        'logged_in': rec.logged_in,
        'num_compromised': rec.num_compromised,
        'root_shell': rec.root_shell,
        'su_attempted': rec.su_attempted,
        'num_root': rec.num_root,
        'num_file_creations': rec.num_file_creations,
        'num_shells': rec.num_shells,
        'num_access_files': rec.num_access_files,
        'num_outbound_cmds': 0,
        'is_host_login': 0,
        'is_guest_login': 0,
        'count': rec.count,
        'srv_count': rec.srv_count,
        'serror_rate': rec.serror_rate,
        'srv_serror_rate': rec.srv_serror_rate,
        'rerror_rate': rec.rerror_rate,
        'srv_rerror_rate': rec.srv_rerror_rate,
        'same_srv_rate': rec.same_srv_rate,
        'diff_srv_rate': rec.diff_srv_rate,
        'srv_diff_host_rate': 0,
        'dst_host_count': rec.dst_host_count,
        'dst_host_srv_count': rec.dst_host_srv_count,
        'dst_host_same_srv_rate': rec.dst_host_same_srv_rate,
        'dst_host_diff_srv_rate': rec.dst_host_diff_srv_rate,
        'dst_host_same_src_port_rate': rec.dst_host_same_src_port_rate,
        'dst_host_srv_diff_host_rate': 0,
        'dst_host_serror_rate': rec.dst_host_serror_rate,
        'dst_host_srv_serror_rate': rec.dst_host_srv_serror_rate,
        'dst_host_rerror_rate': rec.dst_host_rerror_rate,
        'dst_host_srv_rerror_rate': rec.dst_host_srv_rerror_rate,
    }
    
    result = predict_single(features, chosen_model)
    if result['prediction'] == 'attack' and result.get('attack_category', 'unknown') in ('unknown', 'N/A'):
        result['attack_category'] = infer_attack_category(features)
    
    existing = db.query(DetectionResult).filter(DetectionResult.traffic_record_id == rec.id).first()
    if existing:
        existing.prediction = result['prediction']
        existing.confidence = result['confidence']
        existing.model_used = chosen_model
        existing.attack_category = result['attack_category']
        existing.predicted_at = datetime.now(timezone.utc)
    else:
        det = DetectionResult(
            traffic_record_id=rec.id,
            prediction=result['prediction'],
            attack_category=result['attack_category'],
            confidence=result['confidence'],
            model_used=chosen_model,
        )
        db.add(det)
    
    alert_created = False
    if result['prediction'] == 'attack':
        severity = _determine_severity(result['confidence'], result['attack_category'])
        alert = SecurityAlert(
            source_ip=rec.source_ip,
            destination_ip=rec.destination_ip,
            source_port=rec.source_port,
            destination_port=rec.destination_port,
            protocol=rec.protocol,
            attack_category=result['attack_category'],
            severity=severity,
            confidence=result['confidence'],
            description=f"Intrusion detected: {result['attack_category']} attack from {rec.source_ip} to {rec.destination_ip}",
            model_used=chosen_model,
            traffic_record_id=rec.id,
            status="new",
        )
        db.add(alert)
        alert_created = True
    
    db.commit()
    return {
        "message": f"Record #{record_id} classified as {result['prediction'].upper()}",
        "prediction": result['prediction'],
        "attack_category": result['attack_category'],
        "confidence": result['confidence'],
        "model_used": chosen_model,
        "alert_created": alert_created,
    }
