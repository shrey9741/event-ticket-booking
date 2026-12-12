from datetime import timedelta

from app.timeutils import utc_now


def _book(client, auth_header, token, event_id, tickets=1):
    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": tickets},
        headers=auth_header(token),
    )
    return response.json()["id"]


def _cancel(client, auth_header, token, booking_id):
    return client.post(
        f"/api/bookings/{booking_id}/cancel", headers=auth_header(token)
    )


def test_cancel_marks_booking_cancelled_and_returns_seats(
    client, make_event, db_session, user_token, auth_header
):
    event = make_event(code="C-1", seats=10)
    booking_id = _book(client, auth_header, user_token, event.id, 3)
    db_session.refresh(event)
    assert event.seats_available == 7

    response = _cancel(client, auth_header, user_token, booking_id)

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    db_session.refresh(event)
    assert event.seats_available == 10


def test_cancel_requires_token(client, make_event, user_token, auth_header):
    event = make_event(code="C-2")
    booking_id = _book(client, auth_header, user_token, event.id)

    response = client.post(f"/api/bookings/{booking_id}/cancel")

    assert response.status_code == 401


def test_cancel_by_another_user_is_forbidden(
    client, make_event, db_session, user_token, other_user_token, auth_header
):
    event = make_event(code="C-3", seats=10)
    booking_id = _book(client, auth_header, user_token, event.id, 2)

    response = _cancel(client, auth_header, other_user_token, booking_id)

    assert response.status_code == 403
    db_session.refresh(event)
    assert event.seats_available == 8


def test_cancel_twice_is_rejected_and_seats_returned_once(
    client, make_event, db_session, user_token, auth_header
):
    event = make_event(code="C-4", seats=10)
    booking_id = _book(client, auth_header, user_token, event.id, 2)

    first = _cancel(client, auth_header, user_token, booking_id)
    second = _cancel(client, auth_header, user_token, booking_id)

    assert first.status_code == 200
    assert second.status_code == 409
    assert "already cancelled" in second.json()["detail"].lower()
    db_session.refresh(event)
    assert event.seats_available == 10


def test_cancel_after_event_started_is_rejected(
    client, make_event, db_session, user_token, auth_header
):
    event = make_event(code="C-5", seats=10)
    booking_id = _book(client, auth_header, user_token, event.id, 2)
    event.event_date = utc_now() - timedelta(hours=1)
    db_session.commit()

    response = _cancel(client, auth_header, user_token, booking_id)

    assert response.status_code == 400
    db_session.refresh(event)
    assert event.seats_available == 8


def test_cancel_unknown_booking_returns_404(client, user_token, auth_header):
    response = _cancel(client, auth_header, user_token, 9999)

    assert response.status_code == 404
    assert response.json()["detail"] == "Booking not found"