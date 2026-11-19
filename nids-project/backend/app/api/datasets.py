"""
NIDS - Dataset Management API routes
"""
import os
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.core.config import settings
from app.models.user import User
from app.models.dataset import Dataset
from app.models.audit_log import AuditLog
from app.ml.preprocessing import get_dataset_info
from app.ml.sample_data import generate_sample_dataset

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])

MAX_FILE_SIZE = 100 * 1024 * 1024  # 100MB


@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted")
    
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 100MB)")
    
    # Save file
    save_dir = os.path.join(settings.DATA_DIR, "datasets")
    os.makedirs(save_dir, exist_ok=True)
    filepath = os.path.join(save_dir, file.filename)
    
    with open(filepath, 'wb') as f:
        f.write(contents)
    
    # Analyze dataset
    try:
        info = get_dataset_info(filepath)
    except Exception as e:
        os.remove(filepath)
        raise HTTPException(status_code=400, detail=f"Failed to analyze dataset: {str(e)}")
    
    dataset = Dataset(
        name=file.filename.rsplit('.', 1)[0],
        filename=file.filename,
        file_path=filepath,
        file_size=len(contents),
        num_rows=info['num_rows'],
        num_columns=info['num_columns'],
        columns_info=json.dumps(info['columns']),
        column_types=json.dumps(info['column_types']),
        missing_values=json.dumps(info['missing_values']),
        class_distribution=json.dumps(info['class_distribution']),
        dataset_type="nsl-kdd",
        status="uploaded",
        data_source="user_upload",
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)
    
    db.add(AuditLog(
        user_id=current_user.id, username=current_user.username,
        action="dataset_upload", resource_type="dataset", resource_id=dataset.id,
        details=f"Uploaded dataset: {file.filename} ({info['num_rows']} rows)"
    ))
    db.commit()
    
    return {
        "message": f"Dataset uploaded successfully: {info['num_rows']} rows, {info['num_columns']} columns",
        "dataset": {
            "id": dataset.id,
            "name": dataset.name,
            "filename": dataset.filename,
            "num_rows": info['num_rows'],
            "num_columns": info['num_columns'],
            "columns": info['columns'],
            "class_distribution": info['class_distribution'],
        }
    }


@router.get("")
def list_datasets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    datasets = db.query(Dataset).order_by(Dataset.uploaded_at.desc()).all()
    return datasets


@router.get("/{dataset_id}")
def get_dataset(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    # Get preview
    preview = []
    try:
        info = get_dataset_info(dataset.file_path)
        preview = info.get('preview', [])
    except Exception:
        pass
    
    return {
        "dataset": dataset,
        "preview": preview,
    }


@router.post("/{dataset_id}/train")
def train_on_dataset(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Redirect to ML training endpoint."""
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    return {
        "message": "Use POST /api/models/train with dataset_id to train models",
        "dataset_id": dataset_id,
        "dataset_name": dataset.name,
    }


@router.post("/generate-sample")
def generate_sample(
    num_records: int = Query(default=1000, ge=100, le=10000),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate a synthetic sample dataset for demonstration."""
    try:
        filepath = generate_sample_dataset(num_records=num_records)
        info = get_dataset_info(filepath)
        
        # Check if sample dataset already exists
        existing = db.query(Dataset).filter(Dataset.name == "sample_nsl_kdd").first()
        if existing:
            existing.file_path = filepath
            existing.num_rows = info['num_rows']
            existing.num_columns = info['num_columns']
            existing.columns_info = json.dumps(info['columns'])
            existing.column_types = json.dumps(info['column_types'])
            existing.missing_values = json.dumps(info['missing_values'])
            existing.class_distribution = json.dumps(info['class_distribution'])
            existing.file_size = os.path.getsize(filepath)
            existing.status = "uploaded"
            existing.updated_at = datetime.now(timezone.utc)
            db.commit()
            dataset_id = existing.id
        else:
            dataset = Dataset(
                name="sample_nsl_kdd",
                filename="sample_nsl_kdd.csv",
                file_path=filepath,
                file_size=os.path.getsize(filepath),
                num_rows=info['num_rows'],
                num_columns=info['num_columns'],
                columns_info=json.dumps(info['columns']),
                column_types=json.dumps(info['column_types']),
                missing_values=json.dumps(info['missing_values']),
                class_distribution=json.dumps(info['class_distribution']),
                dataset_type="nsl-kdd",
                status="uploaded",
                data_source="sample",
                description="SYNTHETIC SAMPLE DATA generated for demonstration. Not real network traffic.",
            )
            db.add(dataset)
            db.commit()
            db.refresh(dataset)
            dataset_id = dataset.id
        
        return {
            "message": f"Sample dataset generated: {num_records} records (SYNTHETIC DATA - for demonstration only)",
            "dataset_id": dataset_id,
            "num_rows": info['num_rows'],
            "class_distribution": info['class_distribution'],
            "note": "This is synthetic sample data, not real network traffic.",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate sample: {str(e)}")
