import pytest

from app.models import Booking


def _book(client, auth_header, token, event_id, tickets):
    return client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": tickets},
        headers=auth_header(token),
    )


def test_book_requires_token(client, make_event):
    event = make_event(code="B-0")

    response = client.post(f"/api/events/{event.id}/book", json={"tickets": 1})

    assert response.status_code == 401


def test_book_creates_confirmed_booking_with_total_price(
    client, make_event, user_token, auth_header
):
    event = make_event(code="B-1", price=250.0, seats=10)

    response = _book(client, auth_header, user_token, event.id, 2)

    assert response.status_code == 201
    body = response.json()
    assert body["event_id"] == event.id
    assert body["tickets"] == 2
    assert body["total_price"] == 500.0
    assert body["status"] == "confirmed"
    assert body["booked_at"]


def test_book_decreases_seats_available(
    client, make_event, db_session, user_token, auth_header
):
    event = make_event(code="B-2", seats=10)

    _book(client, auth_header, user_token, event.id, 3)

    db_session.refresh(event)
    assert event.seats_available == 7


def test_booking_is_stored_for_the_logged_in_user(
    client, make_event, db_session, user_token, auth_header
):
    event = make_event(code="B-3")
    me = client.get("/api/auth/me", headers=auth_header(user_token)).json()

    _book(client, auth_header, user_token, event.id, 2)

    stored = db_session.query(Booking).one()
    assert stored.user_id == me["id"]
    assert stored.event_id == event.id
    assert stored.tickets == 2
    assert stored.status == "confirmed"


@pytest.mark.parametrize("bad_tickets", [0, -1, 1.5, "two"])
def test_book_rejects_invalid_ticket_counts(
    bad_tickets, client, make_event, db_session, user_token, auth_header
):
    event = make_event(code="B-4", seats=10)

    response = _book(client, auth_header, user_token, event.id, bad_tickets)

    assert response.status_code == 422
    db_session.refresh(event)
    assert event.seats_available == 10
    assert db_session.query(Booking).count() == 0


def test_book_rejects_more_tickets_than_available(
    client, make_event, db_session, user_token, auth_header
):
    event = make_event(code="B-5", seats=3)

    response = _book(client, auth_header, user_token, event.id, 4)

    assert response.status_code == 409
    assert "seats" in response.json()["detail"].lower()
    db_session.refresh(event)
    assert event.seats_available == 3
    assert db_session.query(Booking).count() == 0


def test_book_allows_exact_remaining_seats_then_sold_out(
    client, make_event, db_session, user_token, auth_header
):
    event = make_event(code="B-6", seats=3)

    first = _book(client, auth_header, user_token, event.id, 3)
    assert first.status_code == 201
    db_session.refresh(event)
    assert event.seats_available == 0

    second = _book(client, auth_header, user_token, event.id, 1)
    assert second.status_code == 409


def test_book_rejects_past_event(client, make_event, db_session, user_token, auth_header):
    event = make_event(code="B-7", days_from_now=-1, seats=10)

    response = _book(client, auth_header, user_token, event.id, 1)

    assert response.status_code == 400
    db_session.refresh(event)
    assert event.seats_available == 10


def test_book_unknown_event_returns_404(client, user_token, auth_header):
    response = _book(client, auth_header, user_token, 9999, 1)

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"