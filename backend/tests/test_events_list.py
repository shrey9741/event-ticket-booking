from datetime import datetime, timedelta, timezone

from app.models import Event


def _add_event(db, code, days_from_now):
    """Insert an event directly, bypassing the API, so tests can create past events."""
    when = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=days_from_now)
    db.add(
        Event(
            code=code,
            name=f"Event {code}",
            venue="Main Hall",
            category="concert",
            event_date=when,
            ticket_price=100.0,
            seats_available=50,
        )
    )
    db.commit()


def test_list_events_requires_token(client):
    assert client.get("/api/events").status_code == 401


def test_list_events_returns_only_upcoming(client, db_session, user_token, auth_header):
    _add_event(db_session, "PAST-1", -2)
    _add_event(db_session, "FUTURE-1", 5)

    response = client.get("/api/events", headers=auth_header(user_token))

    assert response.status_code == 200
    codes = [e["code"] for e in response.json()]
    assert codes == ["FUTURE-1"]


def test_list_events_sorted_by_date_ascending(client, db_session, user_token, auth_header):
    _add_event(db_session, "LATER", 20)
    _add_event(db_session, "SOONER", 3)
    _add_event(db_session, "MIDDLE", 10)

    response = client.get("/api/events", headers=auth_header(user_token))

    codes = [e["code"] for e in response.json()]
    assert codes == ["SOONER", "MIDDLE", "LATER"]