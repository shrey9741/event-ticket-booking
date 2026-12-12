from datetime import timedelta

from app.timeutils import utc_now

URL = "/api/events/search"


def _codes(response):
    return [e["code"] for e in response.json()]


def test_search_requires_token(client):
    assert client.get(URL).status_code == 401


def test_search_by_name_is_partial_and_case_insensitive(
    client, make_event, user_token, auth_header
):
    make_event(code="A", name="Rock Night")
    make_event(code="B", name="Jazz Evening")

    response = client.get(URL, params={"name": "rock"}, headers=auth_header(user_token))

    assert response.status_code == 200
    assert _codes(response) == ["A"]


def test_search_by_venue(client, make_event, user_token, auth_header):
    make_event(code="A", venue="Eden Gardens")
    make_event(code="B", venue="Science City")

    response = client.get(URL, params={"venue": "eden"}, headers=auth_header(user_token))

    assert _codes(response) == ["A"]


def test_search_by_category_ignores_case(client, make_event, user_token, auth_header):
    make_event(code="A", category="concert")
    make_event(code="B", category="sports")

    response = client.get(URL, params={"category": "SPORTS"}, headers=auth_header(user_token))

    assert _codes(response) == ["B"]


def test_search_by_date_range(client, make_event, user_token, auth_header):
    make_event(code="NEAR", days_from_now=5)
    make_event(code="MID", days_from_now=10)
    make_event(code="FAR", days_from_now=20)
    params = {
        "date_from": (utc_now() + timedelta(days=8)).isoformat(),
        "date_to": (utc_now() + timedelta(days=15)).isoformat(),
    }

    response = client.get(URL, params=params, headers=auth_header(user_token))

    assert _codes(response) == ["MID"]


def test_search_by_price_range(client, make_event, user_token, auth_header):
    make_event(code="CHEAP", price=50)
    make_event(code="MID", price=150)
    make_event(code="PRICEY", price=300)

    response = client.get(
        URL,
        params={"min_price": 100, "max_price": 200},
        headers=auth_header(user_token),
    )

    assert _codes(response) == ["MID"]


def test_search_combines_filters_and_hides_past_events(
    client, make_event, user_token, auth_header
):
    make_event(code="HIT", name="Rock Night", category="concert", price=100)
    make_event(code="WRONG-CAT", name="Rock Cup", category="sports", price=100)
    make_event(code="TOO-PRICEY", name="Rock Gala", category="concert", price=900)
    make_event(code="PAST", name="Rock Old", category="concert", price=100, days_from_now=-3)

    response = client.get(
        URL,
        params={"name": "rock", "category": "concert", "max_price": 200},
        headers=auth_header(user_token),
    )

    assert _codes(response) == ["HIT"]


def test_search_rejects_inverted_price_range(client, user_token, auth_header):
    response = client.get(
        URL,
        params={"min_price": 500, "max_price": 100},
        headers=auth_header(user_token),
    )

    assert response.status_code == 422