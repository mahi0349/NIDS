"""
NIDS - Dashboard API routes
"""
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, case

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.traffic import TrafficRecord, DetectionResult
from app.models.alert import SecurityAlert
from app.models.dataset import Dataset
from app.models.ml_model import MLModel
from app.schemas.schemas import (
    DashboardSummary, TrafficTrend, AttackDistribution, SeverityDistribution,
)

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def get_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    total_traffic = db.query(func.count(TrafficRecord.id)).scalar() or 0
    
    normal_traffic = (
        db.query(func.count(DetectionResult.id))
        .filter(DetectionResult.prediction == "normal")
        .scalar() or 0
    )
    
    attack_traffic = (
        db.query(func.count(DetectionResult.id))
        .filter(DetectionResult.prediction == "attack")
        .scalar() or 0
    )
    
    detected_total = normal_traffic + attack_traffic
    attack_pct = round((attack_traffic / detected_total * 100), 2) if detected_total > 0 else 0.0
    
    critical_alerts = (
        db.query(func.count(SecurityAlert.id))
        .filter(SecurityAlert.severity == "critical")
        .scalar() or 0
    )
    
    total_alerts = db.query(func.count(SecurityAlert.id)).scalar() or 0
    
    new_alerts = (
        db.query(func.count(SecurityAlert.id))
        .filter(SecurityAlert.status == "new")
        .scalar() or 0
    )
    
    models_trained = (
        db.query(func.count(MLModel.id))
        .filter(MLModel.status == "trained")
        .scalar() or 0
    )
    
    datasets_loaded = db.query(func.count(Dataset.id)).scalar() or 0
    
    return DashboardSummary(
        total_traffic=total_traffic,
        normal_traffic=normal_traffic,
        attack_traffic=attack_traffic,
        attack_percentage=attack_pct,
        critical_alerts=critical_alerts,
        total_alerts=total_alerts,
        new_alerts=new_alerts,
        models_trained=models_trained,
        datasets_loaded=datasets_loaded,
    )


@router.get("/traffic-trends")
def get_traffic_trends(
    days: int = Query(default=30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    
    # Get traffic records with their detections
    records = (
        db.query(
            func.date(TrafficRecord.timestamp).label('date'),
            func.count(TrafficRecord.id).label('total'),
            func.sum(
                case((DetectionResult.prediction == 'normal', 1), else_=0)
            ).label('normal'),
            func.sum(
                case((DetectionResult.prediction == 'attack', 1), else_=0)
            ).label('attack'),
        )
        .outerjoin(DetectionResult, TrafficRecord.id == DetectionResult.traffic_record_id)
        .filter(TrafficRecord.timestamp >= cutoff)
        .group_by(func.date(TrafficRecord.timestamp))
        .order_by(func.date(TrafficRecord.timestamp))
        .all()
    )
    
    return [
        TrafficTrend(
            date=str(r.date) if r.date else "",
            total=r.total or 0,
            normal=r.normal or 0,
            attack=r.attack or 0,
        )
        for r in records
    ]


@router.get("/attack-distribution")
def get_attack_distribution(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    results = (
        db.query(
            DetectionResult.attack_category,
            func.count(DetectionResult.id).label('count'),
        )
        .filter(DetectionResult.prediction == 'attack')
        .group_by(DetectionResult.attack_category)
        .all()
    )
    
    return [
        AttackDistribution(category=r.attack_category or "unknown", count=r.count)
        for r in results
    ]


@router.get("/severity-distribution")
def get_severity_distribution(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    results = (
        db.query(
            SecurityAlert.severity,
            func.count(SecurityAlert.id).label('count'),
        )
        .group_by(SecurityAlert.severity)
        .all()
    )
    
    return [
        SeverityDistribution(severity=r.severity or "unknown", count=r.count)
        for r in results
    ]


@router.get("/recent-alerts")
def get_recent_alerts(
    limit: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alerts = (
        db.query(SecurityAlert)
        .order_by(SecurityAlert.timestamp.desc())
        .limit(limit)
        .all()
    )
    return alerts


@router.get("/recent-traffic")
def get_recent_traffic(
    limit: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    records = (
        db.query(TrafficRecord)
        .order_by(TrafficRecord.timestamp.desc())
        .limit(limit)
        .all()
    )
    
    result = []
    for rec in records:
        detection = db.query(DetectionResult).filter(
            DetectionResult.traffic_record_id == rec.id
        ).first()
        
        result.append({
            "id": rec.id,
            "timestamp": rec.timestamp.isoformat() if rec.timestamp else None,
            "source_ip": rec.source_ip,
            "destination_ip": rec.destination_ip,
            "protocol": rec.protocol,
            "service": rec.service,
            "prediction": detection.prediction if detection else None,
            "attack_category": detection.attack_category if detection else None,
            "confidence": detection.confidence if detection else None,
            "data_source": rec.data_source,
        })
    
    return result
