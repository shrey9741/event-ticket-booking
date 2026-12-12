from app.models import Event


def test_admin_can_update_event(client, make_event, admin_token, auth_header):
    event = make_event(code="UPD-1", name="Old Name", price=100.0)

    response = client.put(
        f"/api/events/{event.id}",
        json={"name": "New Name", "ticket_price": 250.0},
        headers=auth_header(admin_token),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "New Name"
    assert body["ticket_price"] == 250.0
    assert body["code"] == "UPD-1"


def test_regular_user_cannot_update_event(client, make_event, user_token, auth_header):
    event = make_event(code="UPD-2")

    response = client.put(
        f"/api/events/{event.id}", json={"name": "Hacked"}, headers=auth_header(user_token)
    )

    assert response.status_code == 403


def test_update_requires_token(client, make_event):
    event = make_event(code="UPD-3")

    assert client.put(f"/api/events/{event.id}", json={"name": "X"}).status_code == 401


def test_update_unknown_event_returns_404(client, admin_token, auth_header):
    response = client.put(
        "/api/events/9999", json={"name": "X"}, headers=auth_header(admin_token)
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def test_update_rejects_code_used_by_another_event(
    client, make_event, admin_token, auth_header
):
    make_event(code="TAKEN")
    other = make_event(code="OTHER")

    response = client.put(
        f"/api/events/{other.id}", json={"code": "TAKEN"}, headers=auth_header(admin_token)
    )

    assert response.status_code == 409
    assert "code" in response.json()["detail"].lower()


def test_update_allows_keeping_own_code(client, make_event, admin_token, auth_header):
    event = make_event(code="SAME")

    response = client.put(
        f"/api/events/{event.id}",
        json={"code": "SAME", "venue": "New Venue"},
        headers=auth_header(admin_token),
    )

    assert response.status_code == 200
    assert response.json()["venue"] == "New Venue"


def test_update_rejects_negative_price(client, make_event, admin_token, auth_header):
    event = make_event(code="NEG")

    response = client.put(
        f"/api/events/{event.id}", json={"ticket_price": -5}, headers=auth_header(admin_token)
    )

    assert response.status_code == 422


def test_admin_can_delete_event(client, make_event, db_session, admin_token, auth_header):
    event = make_event(code="DEL-1")
    event_id = event.id

    response = client.delete(f"/api/events/{event_id}", headers=auth_header(admin_token))

    assert response.status_code == 204
    assert db_session.query(Event).filter(Event.id == event_id).first() is None


def test_regular_user_cannot_delete_event(client, make_event, user_token, auth_header):
    event = make_event(code="DEL-2")

    response = client.delete(f"/api/events/{event.id}", headers=auth_header(user_token))

    assert response.status_code == 403


def test_delete_unknown_event_returns_404(client, admin_token, auth_header):
    response = client.delete("/api/events/9999", headers=auth_header(admin_token))

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def test_delete_requires_token(client, make_event):
    event = make_event(code="DEL-3")

    assert client.delete(f"/api/events/{event.id}").status_code == 401

def test_cannot_delete_event_that_has_bookings(
    client, make_event, db_session, user_token, admin_token, auth_header
):
    event = make_event(code="DEL-B", seats=10)
    booked = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 1},
        headers=auth_header(user_token),
    )
    assert booked.status_code == 201

    response = client.delete(f"/api/events/{event.id}", headers=auth_header(admin_token))

    assert response.status_code == 409
    assert "bookings" in response.json()["detail"].lower()
    assert db_session.get(Event, event.id) is not None