from datetime import timedelta

from sqlalchemy.orm import Session

from app.models import Event, User
from app.security import hash_password
from app.timeutils import utc_now

SAMPLE_EVENTS = [
    ("CON-001", "Rock Night", "Netaji Indoor Stadium, Kolkata", "concert", 12, 799.0, 120),
    ("CON-002", "Sufi Evenings", "Science City Auditorium, Kolkata", "concert", 25, 599.0, 80),
    ("CNF-001", "DevConf Kolkata", "Biswa Bangla Convention Centre", "conference", 18, 1499.0, 200),
    ("SPT-001", "Derby Day: Mohun Bagan vs East Bengal", "Salt Lake Stadium, Kolkata", "sports", 9, 350.0, 500),
    ("THR-001", "The Last Act", "Academy of Fine Arts, Kolkata", "theatre", 30, 450.0, 60),
    ("CNF-002", "AI Builders Summit", "Taj Bengal, Kolkata", "conference", 45, 2499.0, 150),
]


def seed_admin(db: Session, email: str, password: str, name: str = "Admin") -> User:
    """Create the admin user, or promote an existing user with that email."""
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        user = User(
            name=name,
            email=email,
            password_hash=hash_password(password),
            role="admin",
        )
        db.add(user)
    else:
        user.role = "admin"
    db.commit()
    db.refresh(user)
    return user


def seed_sample_events(db: Session) -> int:
    """Insert sample upcoming events if the table is empty. Returns how many were added."""
    if db.query(Event).count() > 0:
        return 0
    now = utc_now()
    for code, name, venue, category, days, price, seats in SAMPLE_EVENTS:
        db.add(
            Event(
                code=code,
                name=name,
                venue=venue,
                category=category,
                event_date=(now + timedelta(days=days)).replace(hour=18, minute=30, second=0, microsecond=0),
                ticket_price=price,
                seats_available=seats,
            )
        )
    db.commit()
    return len(SAMPLE_EVENTS)