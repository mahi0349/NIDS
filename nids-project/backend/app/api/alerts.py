"""
NIDS - Security Alerts API routes
"""
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.alert import SecurityAlert
from app.models.audit_log import AuditLog
from app.schemas.schemas import AlertResponse, AlertUpdateRequest, AlertNoteRequest

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])


@router.get("")
def list_alerts(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    attack_category: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(SecurityAlert)
    
    if search:
        query = query.filter(
            or_(
                SecurityAlert.source_ip.contains(search),
                SecurityAlert.destination_ip.contains(search),
                SecurityAlert.description.contains(search),
                SecurityAlert.attack_category.contains(search),
            )
        )
    if severity:
        query = query.filter(SecurityAlert.severity == severity)
    if status:
        query = query.filter(SecurityAlert.status == status)
    if attack_category:
        query = query.filter(SecurityAlert.attack_category == attack_category)
    
    total = query.count()
    offset = (page - 1) * page_size
    alerts = query.order_by(SecurityAlert.timestamp.desc()).offset(offset).limit(page_size).all()
    
    return {
        "items": [AlertResponse.model_validate(a) for a in alerts],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0,
    }


@router.get("/{alert_id}", response_model=AlertResponse)
def get_alert(
    alert_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alert = db.query(SecurityAlert).filter(SecurityAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return AlertResponse.model_validate(alert)


@router.patch("/{alert_id}", response_model=AlertResponse)
def update_alert(
    alert_id: int,
    request: AlertUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alert = db.query(SecurityAlert).filter(SecurityAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    if request.status:
        valid_statuses = ['new', 'acknowledged', 'resolved', 'false_positive']
        if request.status not in valid_statuses:
            raise HTTPException(status_code=400, detail=f"Invalid status. Valid: {valid_statuses}")
        
        alert.status = request.status
        if request.status == 'acknowledged':
            alert.acknowledged_by = current_user.username
            alert.acknowledged_at = datetime.now(timezone.utc)
        elif request.status in ('resolved', 'false_positive'):
            alert.resolved_by = current_user.username
            alert.resolved_at = datetime.now(timezone.utc)
    
    if request.notes is not None:
        alert.notes = request.notes
    
    alert.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(alert)
    
    db.add(AuditLog(
        user_id=current_user.id, username=current_user.username,
        action="alert_update", resource_type="alert", resource_id=alert_id,
        details=f"Alert updated: status={alert.status}"
    ))
    db.commit()
    
    return AlertResponse.model_validate(alert)


@router.post("/{alert_id}/notes", response_model=AlertResponse)
def add_note(
    alert_id: int,
    request: AlertNoteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alert = db.query(SecurityAlert).filter(SecurityAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    new_note = f"[{timestamp}] {current_user.username}: {request.note}"
    
    if alert.notes:
        alert.notes = alert.notes + "\n" + new_note
    else:
        alert.notes = new_note
    
    alert.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(alert)
    
    return AlertResponse.model_validate(alert)
