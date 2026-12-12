from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=8)


class UserOut(BaseModel):
    """Public representation of a user. Never exposes the password hash."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class EventCreate(BaseModel):
    code: str = Field(min_length=1)
    name: str = Field(min_length=1)
    venue: str = Field(min_length=1)
    category: str = Field(min_length=1)
    event_date: datetime
    ticket_price: float = Field(ge=0)
    seats_available: int = Field(ge=0)


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    venue: str
    category: str
    event_date: datetime
    ticket_price: float
    seats_available: int
class EventUpdate(BaseModel):
    """Partial update: only the fields that are sent are changed."""

    code: str | None = Field(default=None, min_length=1)
    name: str | None = Field(default=None, min_length=1)
    venue: str | None = Field(default=None, min_length=1)
    category: str | None = Field(default=None, min_length=1)
    event_date: datetime | None = None
    ticket_price: float | None = Field(default=None, ge=0)
    seats_available: int | None = Field(default=None, ge=0)
class BookingCreate(BaseModel):
    """Whole number of tickets, at least 1. Strict so 1.5 or "2" are rejected."""

    tickets: int = Field(strict=True, ge=1)


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: str
class AddSeats(BaseModel):
    """Whole number of seats to add, at least 1."""

    seats: int = Field(strict=True, ge=1)
class BookingDetailOut(BookingOut):
    """A booking with its event details and whether it can still be cancelled."""

    event: EventOut
    can_cancel: bool