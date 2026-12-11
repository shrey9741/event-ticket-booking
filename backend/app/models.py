from sqlalchemy import Column, Integer, String

from app.database import Base
from sqlalchemy import Column, DateTime, Float, Integer, String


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