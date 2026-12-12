from datetime import datetime, timezone


def utc_now() -> datetime:
    """Current UTC time as a naive datetime, matching how event dates are stored."""
    return datetime.now(timezone.utc).replace(tzinfo=None)