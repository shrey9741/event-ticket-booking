from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Booking, Event, User
from app.schemas import BookingCreate, BookingDetailOut, BookingOut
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
@router.get("/api/bookings/me", response_model=list[BookingDetailOut])
def my_bookings(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """List the logged-in user's bookings, newest first."""
    return (
        db.query(Booking)
        .filter(Booking.user_id == user.id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
        .all()
    )


@router.post("/api/bookings/{booking_id}/cancel", response_model=BookingDetailOut)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Cancel own booking before the event starts and return its seats."""
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only cancel your own bookings")
    if booking.status == "cancelled":
        raise HTTPException(status_code=409, detail="Booking is already cancelled")
    if booking.event.event_date <= utc_now():
        raise HTTPException(status_code=400, detail="Event has already started")

    # Atomic status flip: only one concurrent cancel can succeed, so seats
    # are never returned twice.
    flipped = (
        db.query(Booking)
        .filter(Booking.id == booking_id, Booking.status == "confirmed")
        .update({Booking.status: "cancelled"}, synchronize_session=False)
    )
    if flipped == 0:
        db.rollback()
        raise HTTPException(status_code=409, detail="Booking is already cancelled")

    db.query(Event).filter(Event.id == booking.event_id).update(
        {Event.seats_available: Event.seats_available + booking.tickets},
        synchronize_session=False,
    )
    db.commit()
    db.refresh(booking)
    return booking