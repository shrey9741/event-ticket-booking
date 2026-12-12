def test_list_events_requires_token(client):
    assert client.get("/api/events").status_code == 401


def test_list_events_returns_only_upcoming(client, make_event, user_token, auth_header):
    make_event(code="PAST-1", days_from_now=-2)
    make_event(code="FUTURE-1", days_from_now=5)

    response = client.get("/api/events", headers=auth_header(user_token))

    assert response.status_code == 200
    assert [e["code"] for e in response.json()] == ["FUTURE-1"]


def test_list_events_sorted_by_date_ascending(client, make_event, user_token, auth_header):
    make_event(code="LATER", days_from_now=20)
    make_event(code="SOONER", days_from_now=3)
    make_event(code="MIDDLE", days_from_now=10)

    response = client.get("/api/events", headers=auth_header(user_token))

    assert [e["code"] for e in response.json()] == ["SOONER", "MIDDLE", "LATER"]