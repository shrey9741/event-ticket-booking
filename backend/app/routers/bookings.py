from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Booking, Event, User
from app.schemas import BookingCreate, BookingOut
from app.timeutils import utc_now

router = APIRouter(tags=["bookings"])


@router.post("/api/events/{event_id}/book", response_model=BookingOut, status_code=201)
def book_tickets(
    event_id: int,
    payload: BookingCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Book tickets for an upcoming event and decrease its available seats."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.event_date <= utc_now():
        raise HTTPException(status_code=400, detail="Event has already started")

    # Atomic conditional decrement: it only succeeds if enough seats remain,
    # so concurrent requests can never oversell the event.
    updated = (
        db.query(Event)
        .filter(Event.id == event_id, Event.seats_available >= payload.tickets)
        .update(
            {Event.seats_available: Event.seats_available - payload.tickets},
            synchronize_session=False,
        )
    )
    if updated == 0:
        db.rollback()
        raise HTTPException(status_code=409, detail="Not enough seats available")

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=payload.tickets,
        total_price=event.ticket_price * payload.tickets,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking