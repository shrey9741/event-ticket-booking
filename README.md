# TicketHub: Event Ticket Booking System

A full-stack event ticket booking app built as a TDD kata. Users can register, browse and search upcoming events, book tickets and cancel bookings. Admins can create, edit and delete events and add seats.

- **Backend:** FastAPI, SQLAlchemy, SQLite (file-based), JWT auth, pytest
- **Frontend:** React (Vite), Tailwind CSS, React Router, Vitest and Testing Library

## Features
- Register and log in with JWT (bcrypt-hashed passwords); admin and user roles
- Upcoming events list, plus search by name, venue, category, date range and price range
- Book N tickets: seats decrease and the price is snapshotted at booking time
- My Bookings with cancel (owner only, before the event starts, never twice; seats are returned)
- Admin: create, edit and delete events, and add seats
- Business rules enforced on the server: unique event code, ticket count must be a whole number between 1 and the seats available, no booking past events, no cancelling after the start

## Screenshots
| Login | Events | Search |
|---|---|---|
| ![Login](docs/screenshots/login.png) | ![Events](docs/screenshots/events.png) | ![Search](docs/screenshots/search.png) |

| My Bookings | Admin |
|---|---|
| ![My Bookings](docs/screenshots/my-bookings.png) | ![Admin](docs/screenshots/admin.png) |

## Run it locally
Requires Python 3.11+ and Node 20+.

### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python seed.py                      # creates the admin user and sample events
uvicorn app.main:app --reload       # http://localhost:8000 (API docs at /docs)
```
Seeded admin login: `admin@example.com` / `Admin@12345` (override with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables).
Other environment variables: `SECRET_KEY` (JWT signing key) and `CORS_ORIGINS` (default `http://localhost:5173`).

### Frontend
```powershell
cd frontend
npm install
copy .env.example .env              # VITE_API_URL=http://localhost:8000
npm run dev                         # http://localhost:5173
```

## API summary
| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/auth/me | logged in |
| GET | /api/events, /api/events/search | logged in |
| POST | /api/events | admin |
| PUT, DELETE | /api/events/{id} | admin |
| POST | /api/events/{id}/add-seats | admin |
| POST | /api/events/{id}/book | logged in |
| GET | /api/bookings/me | logged in |
| POST | /api/bookings/{id}/cancel | booking owner |

## Tests
```powershell
cd backend
python -m pytest --cov=app --cov-report=term-missing

cd ../frontend
npm test
```
- **Backend:** 73 tests, 98% coverage. Report: [test-report.txt](test-report.txt)
- **Frontend:** 86 tests. Report: [frontend-test-report.txt](frontend-test-report.txt)

## Design notes
- Routers, schemas, models and security helpers are kept separate; auth is handled by reusable dependencies (`get_current_user`, `require_admin`).
- Seats are changed with atomic conditional SQL updates, so concurrent bookings cannot oversell and a booking cannot be cancelled twice.
- Event times are stored as naive UTC and shown in the viewer's local time.
- Deleting an event that has bookings is rejected with 409.

## My AI Usage

**Tools:** I used Claude (Anthropic) in a chat interface for the whole project. The full conversation is linked in [`prompts/`](prompts/).

**How I used it:**
- Planned the architecture, the stack, the timeline and the Red-Green-Refactor steps.
- Generated the test files first for each feature, then the implementations that made them pass.
- Wrote the Tailwind UI components and the seed script.
- Debugged failures together: a missing `return` in the login endpoint, a JWT key-length warning, a wrong test selector, Tailwind v4 class names, and a UTF-16 report file that git stored as binary.
- Every AI-assisted commit carries a `Co-authored-by: Claude` trailer.

**What I did myself:** I set up the environment and the git repository, typed and ran every command, and ran the test suites after each step to confirm the Red and Green results before committing. I debugged the problems that came up along the way (a cancelled install, running pytest from the wrong folder, git path and case issues, malformed files) and cleaned up my own files. I also tested every flow in the browser (register, log in, search, book, cancel and the admin screens), took the screenshots, and chose to keep the project scope focused on the required features.

**Honest notes on the history:**
- Most features follow Red then Green commits. In a few places I committed tests after the implementation (the search endpoint, the bookings list and cancel tests, and the booking dialog tests). The tests were written and run failing first, but committed late.
- A few commits are missing the co-author trailer, and my first coverage report was committed as an empty binary file by mistake. Both were corrected in later commits.

**Reflection:** AI made me much faster at boilerplate, test cases and UI markup, and writing tests first gave me a clear way to check its output instead of trusting it. It still made mistakes I had to catch: a test that looked for the wrong text, indentation errors in code I pasted, and commands that behaved differently on my Windows setup. I learned that AI works best inside a TDD loop, where I stay responsible for running the tests and reading the failures, and that I have to be honest about where I deviated from the process.