from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.database import Base, engine
from app.routers import auth
from app.routers import auth, events


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Create tables on startup (kept simple; migrations are out of scope)."""
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Event Ticket Booking API", lifespan=lifespan)
app.include_router(auth.router)
app.include_router(auth.router)
app.include_router(events.router)