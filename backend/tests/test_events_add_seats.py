import pytest


def _add(client, auth_header, token, event_id, seats):
    return client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": seats},
        headers=auth_header(token),
    )


def test_admin_can_add_seats(client, make_event, db_session, admin_token, auth_header):
    event = make_event(code="S-1", seats=10)

    response = _add(client, auth_header, admin_token, event.id, 50)

    assert response.status_code == 200
    assert response.json()["seats_available"] == 60
    db_session.refresh(event)
    assert event.seats_available == 60


def test_regular_user_cannot_add_seats(client, make_event, db_session, user_token, auth_header):
    event = make_event(code="S-2", seats=10)

    response = _add(client, auth_header, user_token, event.id, 5)

    assert response.status_code == 403
    db_session.refresh(event)
    assert event.seats_available == 10


def test_add_seats_requires_token(client, make_event):
    event = make_event(code="S-3")

    response = client.post(f"/api/events/{event.id}/add-seats", json={"seats": 5})

    assert response.status_code == 401


def test_add_seats_unknown_event_returns_404(client, admin_token, auth_header):
    response = _add(client, auth_header, admin_token, 9999, 5)

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


@pytest.mark.parametrize("bad_seats", [0, -5, 1.5, "ten"])
def test_add_seats_rejects_invalid_amounts(
    bad_seats, client, make_event, db_session, admin_token, auth_header
):
    event = make_event(code="S-4", seats=10)

    response = _add(client, auth_header, admin_token, event.id, bad_seats)

    assert response.status_code == 422
    db_session.refresh(event)
    assert event.seats_available == 10