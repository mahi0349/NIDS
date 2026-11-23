"""
NIDS - Reports API routes
"""
import io
import csv
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Query, Request, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, case

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.core.security import decode_access_token
from app.models.user import User
from app.models.traffic import TrafficRecord, DetectionResult
from app.models.alert import SecurityAlert
from app.models.ml_model import MLModel

router = APIRouter(prefix="/api/reports", tags=["Reports"])


def get_current_user_flexible(
    request: Request,
    token: Optional[str] = Query(None),
    db: Session = Depends(get_db),
) -> User:
    """Accepts either Bearer Authorization header or ?token= query parameter."""
    auth_header = request.headers.get("Authorization")
    raw_token = None
    if auth_header and auth_header.startswith("Bearer "):
        raw_token = auth_header.split(" ", 1)[1]
    elif token:
        raw_token = token
    
    if not raw_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    payload = decode_access_token(raw_token)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or account deactivated")
    return user


@router.get("/summary")
def get_report_summary(
    days: int = Query(default=30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    
    total_traffic = db.query(func.count(TrafficRecord.id)).filter(
        TrafficRecord.timestamp >= cutoff
    ).scalar() or 0
    
    normal_traffic = db.query(func.count(DetectionResult.id)).join(
        TrafficRecord, DetectionResult.traffic_record_id == TrafficRecord.id
    ).filter(
        DetectionResult.prediction == "normal",
        TrafficRecord.timestamp >= cutoff,
    ).scalar() or 0
    
    attack_traffic = db.query(func.count(DetectionResult.id)).join(
        TrafficRecord, DetectionResult.traffic_record_id == TrafficRecord.id
    ).filter(
        DetectionResult.prediction == "attack",
        TrafficRecord.timestamp >= cutoff,
    ).scalar() or 0
    
    # Attack categories
    attack_cats = db.query(
        DetectionResult.attack_category, func.count(DetectionResult.id).label('count')
    ).join(
        TrafficRecord, DetectionResult.traffic_record_id == TrafficRecord.id
    ).filter(
        DetectionResult.prediction == "attack",
        TrafficRecord.timestamp >= cutoff,
    ).group_by(DetectionResult.attack_category).all()
    
    # Severity breakdown
    severity = db.query(
        SecurityAlert.severity, func.count(SecurityAlert.id).label('count')
    ).filter(
        SecurityAlert.timestamp >= cutoff,
    ).group_by(SecurityAlert.severity).all()
    
    # Detection trends
    trends = db.query(
        func.date(TrafficRecord.timestamp).label('date'),
        func.count(TrafficRecord.id).label('total'),
        func.sum(case((DetectionResult.prediction == 'normal', 1), else_=0)).label('normal'),
        func.sum(case((DetectionResult.prediction == 'attack', 1), else_=0)).label('attack'),
    ).outerjoin(
        DetectionResult, TrafficRecord.id == DetectionResult.traffic_record_id
    ).filter(
        TrafficRecord.timestamp >= cutoff,
    ).group_by(func.date(TrafficRecord.timestamp)).order_by(
        func.date(TrafficRecord.timestamp)
    ).all()
    
    # Model performance
    models = db.query(MLModel).filter(MLModel.status == "trained").all()
    
    return {
        "period_days": days,
        "total_traffic": total_traffic,
        "normal_traffic": normal_traffic,
        "attack_traffic": attack_traffic,
        "attack_categories": [{"category": c.attack_category, "count": c.count} for c in attack_cats],
        "severity_breakdown": [{"severity": s.severity, "count": s.count} for s in severity],
        "detection_trends": [
            {"date": str(t.date), "total": t.total, "normal": t.normal or 0, "attack": t.attack or 0}
            for t in trends
        ],
        "models": [
            {
                "name": m.display_name,
                "accuracy": m.accuracy,
                "precision": m.precision_score,
                "recall": m.recall,
                "f1_score": m.f1_score,
            }
            for m in models
        ],
    }


@router.get("/traffic/export")
def export_traffic(
    current_user: User = Depends(get_current_user_flexible),
    db: Session = Depends(get_db),
):
    records = db.query(TrafficRecord).join(
        DetectionResult, TrafficRecord.id == DetectionResult.traffic_record_id, isouter=True
    ).add_columns(
        DetectionResult.prediction,
        DetectionResult.attack_category,
        DetectionResult.confidence,
        DetectionResult.model_used,
    ).order_by(TrafficRecord.timestamp.desc()).limit(10000).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        'ID', 'Timestamp', 'Source IP', 'Destination IP', 'Protocol',
        'Service', 'Duration', 'Src Bytes', 'Dst Bytes',
        'Prediction', 'Attack Category', 'Confidence', 'Model Used', 'Data Source',
    ])
    
    for rec, prediction, attack_cat, confidence, model_used in records:
        writer.writerow([
            rec.id,
            rec.timestamp.isoformat() if rec.timestamp else '',
            rec.source_ip,
            rec.destination_ip,
            rec.protocol,
            rec.service,
            rec.duration,
            rec.src_bytes,
            rec.dst_bytes,
            prediction or '',
            attack_cat or '',
            confidence or '',
            model_used or '',
            rec.data_source,
        ])
    
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=traffic_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"},
    )


@router.get("/alerts/export")
def export_alerts(
    current_user: User = Depends(get_current_user_flexible),
    db: Session = Depends(get_db),
):
    alerts = db.query(SecurityAlert).order_by(SecurityAlert.timestamp.desc()).limit(10000).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        'ID', 'Timestamp', 'Source IP', 'Destination IP', 'Protocol',
        'Attack Category', 'Severity', 'Confidence', 'Status',
        'Description', 'Model Used',
    ])
    
    for alert in alerts:
        writer.writerow([
            alert.id,
            alert.timestamp.isoformat() if alert.timestamp else '',
            alert.source_ip,
            alert.destination_ip,
            alert.protocol,
            alert.attack_category,
            alert.severity,
            alert.confidence,
            alert.status,
            alert.description,
            alert.model_used,
        ])
    
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=alerts_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"},
    )
