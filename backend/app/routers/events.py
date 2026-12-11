from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models import Event
from app.schemas import EventCreate, EventOut

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post("", response_model=EventOut, status_code=201)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    _admin=Depends(require_admin),
):
    """Create a new event (admin only). Event codes must be unique."""
    if db.query(Event).filter(Event.code == payload.code).first():
        raise HTTPException(status_code=409, detail="Event code already exists")

    event = Event(**payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event