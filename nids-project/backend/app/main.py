"""
NIDS - Network Intrusion Detection System
Main FastAPI Application

This application provides:
- ML-based network intrusion detection (Random Forest, Decision Tree, Logistic Regression)
- Traffic analysis from CSV uploads
- Security alert management
- Interactive security dashboard
- Dataset management and model training
- Optional live network monitoring

All detection metrics are computed from actual model predictions.
Sample data is clearly labeled as synthetic.
"""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database.session import init_db, SessionLocal
from app.core.security import hash_password
from app.models.user import User


def _create_initial_admin():
    """Create initial admin user if configured admin does not exist."""
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.username == settings.ADMIN_USERNAME).first()
        if not admin:
            password = settings.ADMIN_PASSWORD or "admin123"
            admin_user = User(
                username=settings.ADMIN_USERNAME,
                email=settings.ADMIN_EMAIL,
                hashed_password=hash_password(password),
                full_name="System Administrator",
                role="admin",
                is_active=True,
            )
            db.add(admin_user)
            db.commit()
            print(f"[NIDS] Initial admin user created: {settings.ADMIN_USERNAME}")
            if password == "admin123":
                print("[NIDS] WARNING: Using default password 'admin123'. Change it immediately via Settings.")
    except Exception as e:
        print(f"[NIDS] Admin setup error: {e}")
        db.rollback()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown."""
    print(f"[NIDS] Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    init_db()
    _create_initial_admin()
    print("[NIDS] Database initialized")
    print(f"[NIDS] API docs: http://localhost:8000/docs")
    yield
    print("[NIDS] Shutting down")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Network Intrusion Detection System with ML-based traffic analysis",
    lifespan=lifespan,
)

# CORS
origins = [o.strip() for o in settings.CORS_ORIGINS.split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
from app.api.auth import router as auth_router
from app.api.dashboard import router as dashboard_router
from app.api.traffic import router as traffic_router
from app.api.alerts import router as alerts_router
from app.api.datasets import router as datasets_router
from app.api.models import router as models_router
from app.api.reports import router as reports_router
from app.api.monitoring import router as monitoring_router

app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(traffic_router)
app.include_router(alerts_router)
app.include_router(datasets_router)
app.include_router(models_router)
app.include_router(reports_router)
app.include_router(monitoring_router)


@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs",
    }


@app.get("/api/health")
def health():
    return {"status": "healthy"}
