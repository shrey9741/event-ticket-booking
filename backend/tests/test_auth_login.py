def _register(client, email="asha@example.com", password="Secret123"):
    client.post(
        "/api/auth/register",
        json={"name": "Asha", "email": email, "password": password},
    )


def test_login_returns_access_token(client):
    _register(client)

    response = client.post(
        "/api/auth/login",
        json={"email": "asha@example.com", "password": "Secret123"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_login_rejects_wrong_password(client):
    _register(client)

    response = client.post(
        "/api/auth/login",
        json={"email": "asha@example.com", "password": "WrongPass1"},
    )

    assert response.status_code == 401


def test_login_rejects_unknown_email(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "Secret123"},
    )

    assert response.status_code == 401