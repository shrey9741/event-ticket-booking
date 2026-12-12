from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import Event, User
from app.security import create_access_token, hash_password
from app.timeutils import utc_now


@pytest.fixture
def db_session():
    """An isolated, throwaway database session per test."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)
    session = TestingSession()
    yield session
    session.close()
    Base.metadata.drop_all(engine)


@pytest.fixture
def client(db_session):
    """TestClient wired to the isolated test database."""

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def _make_token(db_session, email: str, role: str) -> str:
    user = User(
        name=email.split("@")[0],
        email=email,
        password_hash=hash_password("Secret123"),
        role=role,
    )
    db_session.add(user)
    db_session.commit()
    return create_access_token(user.id, role)


@pytest.fixture
def user_token(db_session):
    return _make_token(db_session, "user@example.com", "user")


@pytest.fixture
def admin_token(db_session):
    return _make_token(db_session, "admin@example.com", "admin")


@pytest.fixture
def auth_header():
    """Build an Authorization header from a token."""

    def _build(token: str) -> dict:
        return {"Authorization": f"Bearer {token}"}

    return _build
@pytest.fixture
def make_event(db_session):
    """Factory that inserts an event straight into the test DB (can create past events)."""

    def _make(
        code="EVT-1",
        name=None,
        venue="Main Hall",
        category="concert",
        days_from_now=5,
        price=100.0,
        seats=50,
    ):
        event = Event(
            code=code,
            name=name or f"Event {code}",
            venue=venue,
            category=category,
            event_date=utc_now() + timedelta(days=days_from_now),
            ticket_price=price,
            seats_available=seats,
        )
        db_session.add(event)
        db_session.commit()
        db_session.refresh(event)
        return event

    return _make
@pytest.fixture
def other_user_token(db_session):
    return _make_token(db_session, "other@example.com", "user")