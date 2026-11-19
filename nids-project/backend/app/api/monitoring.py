"""
NIDS - Live Monitoring API routes (Optional feature)

NOTE: Live packet capture requires:
- Administrator/root privileges
- Npcap (Windows) or libpcap (Linux)
- Scapy library (pip install scapy)

This module is OPTIONAL. The CSV-based detection workflow works without it.
Live capture should only be used on networks you own or have explicit
authorization to monitor.
"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.schemas import MonitoringStatus

router = APIRouter(prefix="/api/monitoring", tags=["Monitoring"])

# Global state for monitoring
_monitoring_state = {
    "is_running": False,
    "packets_captured": 0,
    "start_time": None,
}


@router.get("/status", response_model=MonitoringStatus)
def get_status(current_user: User = Depends(get_current_user)):
    scapy_available = False
    try:
        import scapy
        scapy_available = True
    except ImportError:
        pass
    
    msg = ""
    if not scapy_available:
        msg = ("Live monitoring requires Scapy and Npcap. "
               "Install with: pip install scapy and install Npcap from https://npcap.com/. "
               "The CSV-based detection works without these.")
    elif _monitoring_state["is_running"]:
        msg = "Live capture is running."
    else:
        msg = "Live monitoring is available but not running."
    
    return MonitoringStatus(
        is_running=_monitoring_state["is_running"],
        packets_captured=_monitoring_state["packets_captured"],
        start_time=_monitoring_state["start_time"],
        message=msg,
    )


@router.post("/start")
def start_monitoring(current_user: User = Depends(get_current_user)):
    try:
        import scapy.all  # noqa
    except ImportError:
        raise HTTPException(
            status_code=400,
            detail="Scapy is not installed. Install it with 'pip install scapy' "
                   "and install Npcap from https://npcap.com/ for Windows. "
                   "Live capture is an optional feature; CSV-based detection works without it."
        )
    
    if _monitoring_state["is_running"]:
        raise HTTPException(status_code=400, detail="Monitoring is already running")
    
    _monitoring_state["is_running"] = True
    _monitoring_state["start_time"] = datetime.now(timezone.utc)
    _monitoring_state["packets_captured"] = 0
    
    return {
        "message": "Live monitoring started. WARNING: Only capture traffic on networks you own or have authorization to monitor.",
        "status": "running",
    }


@router.post("/stop")
def stop_monitoring(current_user: User = Depends(get_current_user)):
    if not _monitoring_state["is_running"]:
        raise HTTPException(status_code=400, detail="Monitoring is not running")
    
    _monitoring_state["is_running"] = False
    
    return {
        "message": "Live monitoring stopped",
        "packets_captured": _monitoring_state["packets_captured"],
    }
