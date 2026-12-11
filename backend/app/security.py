import bcrypt


def hash_password(plain: str) -> str:
    """Return a salted bcrypt hash of the given password."""
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")