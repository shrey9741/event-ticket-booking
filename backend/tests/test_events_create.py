VALID_EVENT = {
    "code": "CON-001",
    "name": "Rock Night",
    "venue": "Netaji Indoor Stadium",
    "category": "concert",
    "event_date": "2030-01-15T18:30:00",
    "ticket_price": 499.0,
    "seats_available": 100,
}


def test_admin_can_create_event(client, admin_token, auth_header):
    response = client.post(
        "/api/events", json=VALID_EVENT, headers=auth_header(admin_token)
    )

    assert response.status_code == 201
    body = response.json()
    assert body["id"]
    assert body["code"] == "CON-001"
    assert body["name"] == "Rock Night"
    assert body["seats_available"] == 100


def test_regular_user_cannot_create_event(client, user_token, auth_header):
    response = client.post(
        "/api/events", json=VALID_EVENT, headers=auth_header(user_token)
    )

    assert response.status_code == 403


def test_create_event_requires_token(client):
    response = client.post("/api/events", json=VALID_EVENT)

    assert response.status_code == 401


def test_create_event_rejects_duplicate_code(client, admin_token, auth_header):
    headers = auth_header(admin_token)
    first = client.post("/api/events", json=VALID_EVENT, headers=headers)
    assert first.status_code == 201

    response = client.post("/api/events", json=VALID_EVENT, headers=headers)

    assert response.status_code == 409
    assert "code" in response.json()["detail"].lower()


def test_create_event_rejects_negative_price_and_seats(
    client, admin_token, auth_header
):
    headers = auth_header(admin_token)

    bad_price = {**VALID_EVENT, "ticket_price": -1}
    bad_seats = {**VALID_EVENT, "code": "CON-002", "seats_available": -5}

    assert client.post("/api/events", json=bad_price, headers=headers).status_code == 422
    assert client.post("/api/events", json=bad_seats, headers=headers).status_code == 422