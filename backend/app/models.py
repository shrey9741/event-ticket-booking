from sqlalchemy.orm import relationship
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String

from app.database import Base
from app.timeutils import utc_now


class User(Base):
    """A registered user. `role` is either 'user' or 'admin'."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False, default="user")
class Event(Base):
    """A bookable event. `event_date` is stored as naive UTC."""

    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=False, index=True)
    venue = Column(String, nullable=False, index=True)
    category = Column(String, nullable=False, index=True)
    event_date = Column(DateTime, nullable=False, index=True)
    ticket_price = Column(Float, nullable=False)
    seats_available = Column(Integer, nullable=False)
class Booking(Base):
    """A user's booking of tickets for an event.

    `total_price` is a snapshot (ticket price at booking time x tickets), so later
    price changes never alter existing bookings. `status` is 'confirmed' or 'cancelled'.
    """

    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    event_id = Column(Integer, ForeignKey("events.id"), nullable=False, index=True)
    tickets = Column(Integer, nullable=False)
    total_price = Column(Float, nullable=False)
    booked_at = Column(DateTime, nullable=False, default=utc_now)
    status = Column(String, nullable=False, default="confirmed")
    event = relationship("Event")

    @property
    def can_cancel(self) -> bool:
        """A booking can be cancelled while it is confirmed and its event has not started."""
        return self.status == "confirmed" and self.event.event_date > utc_now()