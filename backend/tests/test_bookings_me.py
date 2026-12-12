from datetime import timedelta

from app.timeutils import utc_now

URL = "/api/bookings/me"


def _book(client, auth_header, token, event_id, tickets=1):
    return client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": tickets},
        headers=auth_header(token),
    )


def test_my_bookings_requires_token(client):
    assert client.get(URL).status_code == 401


def test_my_bookings_empty_for_new_user(client, user_token, auth_header):
    response = client.get(URL, headers=auth_header(user_token))

    assert response.status_code == 200
    assert response.json() == []


def test_my_bookings_returns_only_own_with_event_details(
    client, make_event, user_token, other_user_token, auth_header
):
    mine = make_event(code="M-1", name="Mine One", price=100.0)
    theirs = make_event(code="M-2", name="Theirs")
    _book(client, auth_header, user_token, mine.id, 2)
    _book(client, auth_header, other_user_token, theirs.id, 1)

    response = client.get(URL, headers=auth_header(user_token))

    assert response.status_code == 200
    bookings = response.json()
    assert len(bookings) == 1
    assert bookings[0]["tickets"] == 2
    assert bookings[0]["total_price"] == 200.0
    assert bookings[0]["status"] == "confirmed"
    assert bookings[0]["event"]["name"] == "Mine One"
    assert bookings[0]["can_cancel"] is True


def test_my_bookings_are_newest_first(client, make_event, user_token, auth_header):
    first = make_event(code="N-1")
    second = make_event(code="N-2")
    _book(client, auth_header, user_token, first.id)
    _book(client, auth_header, user_token, second.id)

    response = client.get(URL, headers=auth_header(user_token))

    assert [b["event"]["code"] for b in response.json()] == ["N-2", "N-1"]


def test_my_bookings_cannot_cancel_once_event_started(
    client, make_event, db_session, user_token, auth_header
):
    event = make_event(code="P-1")
    _book(client, auth_header, user_token, event.id)
    event.event_date = utc_now() - timedelta(hours=1)
    db_session.commit()

    response = client.get(URL, headers=auth_header(user_token))

    assert response.json()[0]["can_cancel"] is False