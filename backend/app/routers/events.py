from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models import Event
from app.schemas import EventCreate, EventOut
from app.dependencies import get_current_user, require_admin
from app.timeutils import utc_now
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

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

@router.get("", response_model=list[EventOut])
def list_events(
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
):
    """List upcoming events, soonest first."""
    return (
        db.query(Event)
        .filter(Event.event_date > utc_now())
        .order_by(Event.event_date.asc())
        .all()
    )
@router.get("/search", response_model=list[EventOut])
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
):
    """Search upcoming events. All filters are optional and combined with AND."""
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(status_code=422, detail="min_price cannot exceed max_price")
    if date_from is not None and date_to is not None and date_from > date_to:
        raise HTTPException(status_code=422, detail="date_from cannot be after date_to")

    query = db.query(Event).filter(Event.event_date > utc_now())
    if name:
        query = query.filter(Event.name.ilike(f"%{name}%"))
    if venue:
        query = query.filter(Event.venue.ilike(f"%{venue}%"))
    if category:
        query = query.filter(func.lower(Event.category) == category.lower())
    if date_from is not None:
        query = query.filter(Event.event_date >= date_from)
    if date_to is not None:
        query = query.filter(Event.event_date <= date_to)
    if min_price is not None:
        query = query.filter(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.filter(Event.ticket_price <= max_price)

    return query.order_by(Event.event_date.asc()).all()