from sqlalchemy import Column, Integer, String

from app.database import Base


class User(Base):
    """A registered user. `role` is either 'user' or 'admin'."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False, default="user")