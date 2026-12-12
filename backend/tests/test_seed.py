from app.models import Event, User
from app.security import verify_password
from app.seed import seed_admin, seed_sample_events


def test_seed_admin_creates_admin_with_hashed_password(db_session):
    user = seed_admin(db_session, "boss@example.com", "Admin@12345")

    assert user.role == "admin"
    assert user.password_hash != "Admin@12345"
    assert verify_password("Admin@12345", user.password_hash)


def test_seed_admin_is_idempotent(db_session):
    seed_admin(db_session, "boss@example.com", "Admin@12345")
    seed_admin(db_session, "boss@example.com", "Admin@12345")

    assert db_session.query(User).count() == 1


def test_seed_admin_promotes_existing_user(db_session):
    db_session.add(User(name="Sam", email="sam@example.com", password_hash="x", role="user"))
    db_session.commit()

    user = seed_admin(db_session, "sam@example.com", "Admin@12345")

    assert user.role == "admin"
    assert db_session.query(User).count() == 1


def test_seed_sample_events_adds_upcoming_events_once(db_session):
    first = seed_sample_events(db_session)
    second = seed_sample_events(db_session)

    assert first > 0
    assert second == 0
    events = db_session.query(Event).all()
    assert len(events) == first
    assert len({e.code for e in events}) == first