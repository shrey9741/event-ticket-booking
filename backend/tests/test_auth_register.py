def test_register_creates_user_and_hides_password(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Asha", "email": "asha@example.com", "password": "Secret123"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "asha@example.com"
    assert body["role"] == "user"
    assert "password" not in body
def test_register_rejects_duplicate_email(client):
    payload = {"name": "Asha", "email": "asha@example.com", "password": "Secret123"}
    client.post("/api/auth/register", json=payload)

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 409
    assert "already registered" in response.json()["detail"].lower()


def test_register_rejects_short_password(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Asha", "email": "asha@example.com", "password": "short"},
    )

    assert response.status_code == 422