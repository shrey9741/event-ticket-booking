"""Seed an admin account and sample events: `python seed.py` (run from backend/)."""
import os

from app.database import Base, SessionLocal, engine
from app.seed import seed_admin, seed_sample_events

if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    email = os.getenv("ADMIN_EMAIL", "admin@example.com")
    password = os.getenv("ADMIN_PASSWORD", "Admin@12345")
    with SessionLocal() as db:
        seed_admin(db, email, password)
        added = seed_sample_events(db)
    print(f"Admin ready: {email} / {password}")
    print(f"Sample events added: {added}")