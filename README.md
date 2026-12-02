# CS 422 Project 2: Emerald City Chess Hub

<blockquote>

**Authors:** Enzo Flores, Jesse Kyle, Aaron Richards, Arav Sarma
**Last Modified:** December 1, 2026
**Description:** A website for the University of Oregon Emerald City Chess Club: meeting times, events, announcements, an Elo leaderboard, a photo gallery, account-free member registration, and an officer dashboard.

</blockquote>

<br>

## REQUIREMENTS

- **Install Docker Desktop and open the application** to have it running. Nothing else needs to be installed: Node.js and all frontend tooling run inside the Docker build, and the backend uses only the Python Standard Library.
- **No online accounts** are needed. Everything runs locally.
- Port **8000** must be free.

<br>

## STEP-BY-STEP INSTRUCTIONS TO INSTALL & RUN PROGRAM

<blockquote>

**Step 1 - Open the Docker Desktop app** and wait until it says Docker is running.

**Step 2 - Open a terminal in the project folder** (the folder containing `docker-compose.yml`). 
After unzipping the project 2 folder, run the following command in the terminal:

```
cd path/to/422-p2
```

From here on, any commands will be entered into the currently 
opened terminal. 

**Step 3 - Build and start the program:**

```
docker compose up -d --build
```

The first build takes a few minutes (it downloads the base images and compiles the frontend). Later builds are faster. On first start the container automatically:
- creates the SQLite database in `data/chess_hub.db`,
- loads realistic sample data: 10 members, 12 rated games, 5 events, 3 announcements (see [Sample Data Seeding](#sample-data-seeding-seed_datapy)),
- imports the 5 club photos from `chessclub_gallery/` into the homepage gallery,
- creates the default officer account.

**Step 4. Confirm it's running:**

```
docker compose ps
```

Wait until the `STATUS` column shows `healthy` (about 30 seconds). See [Check that it's working](#check-that-its-working) for details.

**Step 5. Open the site** in a browser at **http://localhost:8000**.

**Step 6. Log in as an officer** (optional): go to **http://localhost:8000/#/officer** and sign in with username `admin`, password `chessclub2026`.

**Step 7. When finished, stop the app:**

```
docker compose down
```

Your data stays in the `data/` folder. Run `docker compose up -d` to start again.

</blockquote>


### Check That it is Working

```
docker compose ps
```

The `STATUS` column shows `healthy` once every component passes its check (allow about 30 seconds after starting). Docker re-checks every 30 seconds and shows `unhealthy` if anything fails.

For details on each component, open http://localhost:8000/api/health:

```json
{"status": "ok", "checks": {"database": "ok", "standings": "ok", "gallery": "ok", "frontend": "ok"}}
```

If a component fails, the endpoint returns HTTP 503 and that component's entry contains the error. Startup progress and errors are in the logs:

```
docker compose logs -f
```

A successful start prints the seeded data summary, the number of gallery photos imported, and `Emerald City Chess Hub listening on http://0.0.0.0:8000`.


### Stop, Restart, & Reset

| Task | Command |
| :--- | :--- |
| Stop | `docker compose down` |
| Start again (data is kept) | `docker compose up -d` |
| Rebuild after changing code | `docker compose up -d --build` |
| Reset to a fresh install | `docker compose down`, delete `data/chess_hub.db` and the `data/gallery/` folder, then `docker compose up -d --build` |

All data (database and uploaded photos) is stored in the `data/` folder on the host, so stopping, restarting, and rebuilding never lose it.


### Run Automated Tests (Optional)

The tests use only the Python Standard Library, so no venv or packages are needed. From the project folder:

```
python3 -m unittest tests/test_api.py tests/test_database.py tests/test_elo.py
```

(On Windows, use `python` instead of `python3`.)

### Troubleshooting

| Problem | Fix |
| :--- | :--- |
| `port is already allocated` | Something else is using port 8000. Stop it, or change the left side of `"8000:8000"` in `docker-compose.yml` (e.g. `"8080:8000"`) and open that port instead. |
| Phone says "site can't be reached" | Use the computer's IP address, not `localhost`; make sure the phone is on the same Wi-Fi (not a guest network). |
| Page loads but shows old content | Run `docker compose up -d --build` after code changes, then refresh. |
| Container shows `unhealthy` | Open http://localhost:8000/api/health to see which component failed, and check `docker compose logs`. |

<br>


## WEBSITE FEATURES & THEIR LOCATIONS

| What | Where |
| :--- | :--- |
| Public site | http://localhost:8000 |
| Standings | http://localhost:8000/#/standings |
| Officer dashboard | http://localhost:8000/#/officer: username `admin`, password `chessclub2026` |
| From a phone on the same Wi-Fi | `http://<this-computer's-IP>:8000` (on a Mac: `ipconfig getifaddr en0`; on Windows: `ipconfig`, "IPv4 Address") |

Suggested walkthrough to see every feature working:
1. **Home:** next meeting, photo gallery, upcoming events, announcements, social links.
2. **Join the club:** register with any `@uoregon.edu` email. Registering the same email twice shows the duplicate-email error.
3. **Standings:** the seeded leaderboard and recent games, including a "Former Member" game.
4. **Officers → Match entry:** record a game and watch both players' ratings change on Standings.
5. **Officers → Roster / Events / Announcements / Gallery:** add, edit, and delete items; changes appear on the public site immediately.
6. **Officers → QR flyer:** generate a printable flyer (use the computer's IP address, not `localhost`, so phones can open it).


<br>

## PROJECT FILE STRUCTURE

The **Emerald City Chess Hub** project follows a strictly modular, Dockerized architecture with strict separation of concerns (e.g., SQLite isolation, modular User Interface (UI) components). 
Below is the complete directory layout and module breakdown:

### Directory Layout

```text
ec-chesshub/
├── backend/             # HTTP server, authentication, and payload validation
├── chessclub_gallery/   # Bundled club photos, imported once into the homepage carousel
├── data/                # Persistent SQLite database storage (mounted volume)
├── database/            # SQLite schema and encapsulated data persistence layer
├── frontend/            # React, TypeScript, and Tailwind CSS client interface
├── standings/           # Elo rating calculation engine (K=32) and sorting logic
├── tests/               # Unit and integration test suite
├── docker-compose.yml   # Service orchestration for local and production deployment
├── Dockerfile           # Multi-stage container build configuration
├── README.md            # Project documentation and setup guide
└── seed_data.py         # Sample-data seeding script for testing and demos
```


### Module Breakdown

| Module | Key Files | Responsibility & Boundaries |
| :--- | :--- | :--- |
| **`backend/`** | `server.py` | HTTP request routing, payload validation, and officer auth. No direct `sqlite3` imports. |
| **`database/`** | `schema.sql`, `db_manager.py` | **Exclusive owner of `sqlite3`**. Handles schema setup, parameterized queries, and Personally Identifiable Information (PII) purging. |
| **`standings/`** | `elo_service.py` | Computes $K=32$ Elo rating updates and sorts player standings. |
| **`frontend/`** | `src/components/`, `src/services/` | React + TypeScript + Tailwind UI and typed `ApiClient` wrapper. |
| **`tests/`** | `test_database.py`, `test_elo.py`, `test_api.py` | Unit and API integration tests using Python's `unittest`. |
| **`data/`** | `.gitkeep` *(runtime: `*.db`)* | Mounted volume for persistent SQLite storage; database files ignored in Git. |
| **`backend/`** *(gallery)* | `gallery.py` | Saves, lists, re-captions, and deletes carousel photos. Image files live in `data/gallery/`; captions go through `DatabaseManager`. |
| **`seed_data.py`** | *(project root)* | Populates sample members, Elo-rated games, events, and announcements. No direct `sqlite3` imports; uses `DatabaseManager` and `EloStandingsService`. |

<br>


## ARCHITECTURE OVERVIEW

The whole app runs as **one Docker container and one Python process**, serving both the website and the JavaScript Object Notation (JSON) Application Programming Interface (API) from the same address (port 8000):

```text
 Browser (phone or laptop)
   │  loads index.html + JS/CSS once, then calls the API
   ▼
 backend/server.py ── ChessHubServer (Python http.server)
   │   ├── /api/*        → JSON routes (validator.py checks input, auth.py guards officer routes)
   │   ├── /gallery/*    → carousel photos (gallery.py)
   │   └── everything else → compiled React app (backend/static/)
   │
   ├── standings/elo_service.py   Elo math + leaderboard ranking (no database or HTTP code)
   └── database/db_manager.py     the only module that touches SQLite
                │
                ▼
          data/chess_hub.db  +  data/gallery/   (bind-mounted, survives rebuilds)
```

**Why one container and one origin:**
- **Easy to run:** officers start the whole site with a single `docker compose up -d`, and nothing besides Docker has to be installed (NFR-02).
- **No cross-origin setup:** the frontend and API share a domain, so the frontend uses plain relative Uniform Resource Locator (URL) like `/api/events` with no CORS configuration.
- **Works on a phone:** one address (`http://<computer-IP>:8000`) is all a phone needs, which keeps the QR flyer simple.


### Frontend Architecture

#### Technology Stack & Justification

| Choice | Why |
| :--- | :--- |
| **React 18** | Component model fits the site's repeated pieces (cards, forms, lists), and it's widely known by the team. |
| **TypeScript** | API response shapes are typed, so a backend field rename shows up as a compile error instead of a blank page. `npm run build` runs `tsc --noEmit` first, so type errors fail the Docker build. |
| **Tailwind CSS** | Styles live next to the markup, with no separate CSS files to keep in sync. The custom `brand` emerald palette in `tailwind.config.js` was chosen so text and buttons meet WCAG 2.1 AA contrast (NFR-07). |
| **Vite** | Fast dev server with instant reload, and it compiles the app down to static files that Python can serve. |
| **`qrcode` (only extra runtime library)** | Generates the flyer QR code in the browser, so no external QR service sees the club's address. |

Dependencies are kept deliberately small (React, React DOM, `qrcode`): fewer packages means fewer things to break or update over the life of a student club project.

#### Source Layout

```text
frontend/src/
├── main.tsx                  # Mounts <App /> into index.html
├── App.tsx                   # Header, nav, footer, hash router, registration modal
├── config.ts                 # Club name, social links, feature flags, UO email rule
├── index.css                 # Tailwind layers + print styles for the flyer
├── services/
│   └── ApiClient.ts          # Every API call, plus the TypeScript types for each response
└── components/
    ├── ui.tsx                # Shared building blocks: Card, Field, Alert, buttons, date helpers
    ├── PublicHubView.tsx     # Homepage: next meeting, gallery, events, announcements, links
    ├── PhotoCarousel.tsx     # Homepage photo carousel
    ├── StandingsView.tsx     # Leaderboard + recent match results
    ├── RegistrationModal.tsx # Account-free sign-up form
    ├── OfficerDashboardView.tsx  # Officer login + tabbed dashboard
    └── officer/              # One panel per dashboard tab
        ├── session.ts        # Shared session type + status/error hook
        ├── MatchEntryPanel.tsx, MembersPanel.tsx, EventsPanel.tsx,
        ├── AnnouncementsPanel.tsx, GalleryPanel.tsx, FlyerPanel.tsx
```

#### Key Design Decisions

- **Hash routing (`#/`, `#/standings`, `#/officer`).** The app is one `index.html`, and the page is picked from the part after `#`. The browser never sends that part to the server, so refreshing or opening a shared link always works, and the Python server needs no routing rules for frontend pages. A router library wasn't needed for three pages.

- **One API client (`services/ApiClient.ts`).** Every request goes through one file. It acts as the written contract between frontend and backend: the backend team can read it to see every endpoint, payload and response shape. It also turns every failure into a single `ApiError` with a readable message, so components don't each handle HTTP details.

- **No global state library.** Each view fetches its own data when it opens and keeps it in React state. The data is small and always fresh from the server, so Redux or a similar library would add complexity without benefit. It also means officers' changes show up on the public pages the next time they load.

- **Officer sessions in `sessionStorage`.** The login token is kept per browser tab and is cleared when the tab closes, which suits shared club laptops. Any `401` response, from any panel, sends the officer back to the login screen with a "session expired" notice (handled once in `OfficerDashboardView`).

- **Officer panels are separate files.** Each dashboard tab is its own component with the same shape (form on one side, list on the other), so adding a tab (like Gallery) doesn't touch the others.

- **Shared UI kit (`ui.tsx`).** Buttons, inputs, cards and alerts come from one place, so the site looks consistent and accessibility details (labels, focus rings, error announcements) are written once.

- **Mobile first.** Most visitors arrive by scanning a QR flyer on a phone, so layouts start as a single column and only split into columns on wider screens. The homepage puts the next meeting time and place first, since that's what a newcomer needs.

- **Accessibility built in.** Forms use real `<label>`s and announce errors to screen readers, the registration dialog keeps keyboard focus inside it and closes with Escape, tabs and the carousel use ARIA roles, and animations respect the "reduce motion" setting.

- **Two-step deletes.** Deleting anything asks for a second click on a red "Confirm delete" button, so a mis-tap on a phone can't remove data.

- **Club details in `config.ts`.** Social links, club name and the UO email rule live in one file, so officers can update them without hunting through components. Unfinished features (like RSVP) are hidden behind `FEATURES` flags there until the backend supports them.

- **Browser-side photo resizing.** The Gallery tab shrinks large photos before uploading, which keeps uploads fast on phone data and the homepage quick to load.


### Backend Architecture

#### Layers

| Layer | File(s) | Responsibility | Not allowed to |
| :--- | :--- | :--- | :--- |
| HTTP | `backend/server.py` | Route requests, read/write JSON, map errors to status codes, serve static files | Run SQL or compute ratings |
| Validation | `backend/validator.py` | Check and clean every request body before it's used | Touch the database |
| Auth | `backend/auth.py` | Hash and check officer passwords, issue and verify session tokens | Run SQL directly |
| Gallery files | `backend/gallery.py` | Save, serve and delete carousel image files | Run SQL directly |
| Business logic | `standings/elo_service.py` | Elo calculations and leaderboard ranking | Handle HTTP or SQL |
| Persistence | `database/db_manager.py` + `schema.sql` | All SQLite access | Know about HTTP |

**Why the strict layers (NFR-03):** each team member could build and test their module in parallel. The database can be swapped or changed without touching routes, Elo math can be unit-tested without a server, and there is exactly one place to audit for SQL injection.

#### Key Design Decisions

- **Python standard library only.** The server uses `http.server` (`ThreadingHTTPServer`), `sqlite3`, `hashlib` and `json`, with no Flask, Django or `pip install`. The Docker image stays small, there are no third-party security updates to track, and the code runs on any Python 3.11+ install. `ThreadingHTTPServer` handles each request on its own thread, which is plenty for a club-sized site.
- **SQLite in a bind-mounted file.** A single file (`data/chess_hub.db`) needs no database server, is easy to back up (copy one file), and survives rebuilds because `data/` lives on the host.
- **A new connection per database operation.** `DatabaseManager._get_connection()` opens, commits (or rolls back) and always closes the connection. Leaving connections open causes file-lock errors on Windows and leaks file handles over time.
- **Parameterized queries everywhere.** All SQL uses `?` placeholders, never string formatting, which prevents SQL injection.
- **Atomic match recording.** Saving a game and updating both players' ratings happens in one transaction (`record_match_and_ratings`), so a crash can never leave a game saved with stale ratings.
- **Ranks are computed, not stored (FR-10).** The leaderboard is sorted by rating each time it's requested, so ranks can never get out of sync with ratings.
- **"Former Member" history (FR-11, FR-12).** Un-enrolling a member deletes their name and email (PII), but their past games stay, with their side relabelled "Former Member". This protects privacy without changing opponents' records.
- **Validation at the edge.** Every request body goes through `PayloadValidator` before reaching the database: required fields, length limits, `@uoregon.edu` emails, valid match outcomes. Bad input gets a clear `400` instead of a database error.
- **Consistent errors.** Every error is JSON `{"error": "message"}` with a matching status: `400` invalid input, `401` not logged in, `404` not found, `409` duplicate email, `500` server problem. The frontend shows the message directly.
- **Officer auth.** Passwords are stored only as salted PBKDF2-SHA256 hashes (120,000 iterations). Logging in returns a random bearer token valid for 8 hours. Tokens are kept in memory, which keeps the design simple, but restarting the server logs all officers out. A default officer account is created on first start from `OFFICER_USERNAME` / `OFFICER_PASSWORD` (change these before real use).
- **Request size limits.** JSON bodies are capped at 1 MB. Photo uploads get a 12 MB limit, and the server checks the officer's login *before* reading an upload, so only officers can send large requests.
- **Uploads checked by content, not by name.** Uploaded images are identified from their first bytes (JPEG, PNG, GIF, WebP) and saved under random server-generated names. Only names matching that pattern are ever served, which blocks path tricks like `../`.
- **Standings bridge with fallback.** `server.py` wraps `EloStandingsService` in a small adapter and has a built-in fallback, so the API kept working while the standings module was still being written in parallel.

#### Configuration

All settings come from environment variables, set in `docker-compose.yml`:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `HOST` / `PORT` | `0.0.0.0` / `8000` | Where the server listens (`0.0.0.0` lets phones on the Wi-Fi connect) |
| `DB_PATH` | `data/chess_hub.db` | SQLite file |
| `STATIC_DIR` | `frontend/dist` (`/app/backend/static` in Docker) | Compiled frontend |
| `OFFICER_USERNAME` / `OFFICER_PASSWORD` | `admin` / `chessclub2026` | Default officer account created on first start |
| `GALLERY_DIR` | `gallery/` next to the database | Carousel photo storage |
| `GALLERY_SEED_DIR` | `chessclub_gallery` | Photos imported once on first start |
| `SEED_DATA` | `"true"` in compose | Run `seed_data.py` before starting the server |

#### Running the tests

From the project root (no Docker needed):

```
python -m unittest tests/test_api.py tests/test_database.py tests/test_elo.py
```

`test_api.py` starts a real server on a random port with a temporary database, so tests never touch `data/`.

<br>


## SAMPLE DATA & SEEDING (`seed_data.py`)

### Purpose

A fresh install starts with an empty database, so there is nothing on the standings, events, or announcements pages. `seed_data.py` fills the database with realistic sample data, so the site can be tested locally and shown in live demos right away:

- **10 members** across all skill tiers, each with a starting Elo rating.
- **12 completed games**, recorded through `EloStandingsService`, so ratings and standings are updated with the real K=32 Elo logic.
- **1 un-enrolled member** (Jordan Taylor), whose past games still appear under a "Former Member" label (FR-12: match history is kept after a member leaves).
- **5 upcoming club events** and **3 announcements**.

Like the backend, the script never imports `sqlite3` directly (NFR-03). All writes go through `DatabaseManager` and `EloStandingsService`, so the seeded data follows the same validation and rating rules as data entered through the website.

### How it Runs Through Docker

Seeding runs automatically when the container starts:

1. The `Dockerfile` copies `seed_data.py` into the image next to `backend/`, `database/`, and `standings/`.
2. The container's start command (`CMD`) is a small shell script. If the `SEED_DATA` environment variable is `"true"`, it first runs `python seed_data.py`, then starts the server with `exec python -m backend.server`.
3. `docker-compose.yml` sets `SEED_DATA: "true"`, so a normal start seeds the database:

   ```
   docker compose up -d --build
   ```

4. The seed script writes to `DB_PATH` (`/app/data/chess_hub.db`). That is the same bind-mounted `./data` folder the server uses, so the data persists across restarts and rebuilds.

Notes on the design:

- **Safe to run on every start.** The script skips members whose email already exists, and it only adds games, events, and announcements when those tables are empty. Restarting the container does not create duplicates.
- **Never blocks the server.** If seeding fails, the error is logged (see `docker compose logs chess-hub`) and the server still starts.
- **Clean shutdown.** `exec` replaces the shell with the Python server, so `docker compose down` sends the stop signal straight to the server and it shuts down immediately.

### Common Tasks

| Task | How |
| :--- | :--- |
| Check that seeding ran | `docker compose logs chess-hub`: shows the counts added and the top 5 standings |
| Reset to fresh sample data | `docker compose down`, delete `data/chess_hub.db`, then `docker compose up -d --build` |
| Turn seeding off (real club use) | Set `SEED_DATA: "false"` in `docker-compose.yml`, delete `data/chess_hub.db` for an empty start, then `docker compose up -d --build` |
| Seed without Docker | From the project root: `python seed_data.py` (writes to `data/chess_hub.db` by default) |

> **Note:** While seeding is on, sample events or announcements come back on the next restart if every event or announcement has been deleted, because the script refills empty tables. Turn seeding off before the site is used for real club data.

<br>


## HOMEPAGE PHOTO GALLERY

The homepage shows a photo carousel below the "Next meeting" banner. Each photo can have a caption, which is shown in a small grey bar along the bottom of the photo. The carousel advances every 6 seconds and pauses on hover or focus. It also supports arrow buttons, dots, the keyboard arrow keys, and swiping on phones. Auto-advance is turned off for users who prefer reduced motion. If there are no photos, the section is hidden.

### Where Photos Come From

- **First start:** the photos in `chessclub_gallery/` are copied into `data/gallery/` once, with blank captions. A `data/gallery/.imported` marker file records that this happened, so photos that officers delete later don't come back on restart.
- **After that:** officers manage everything in **Officer dashboard → Gallery**:
  - **Add a photo:** choose a JPEG, PNG, WebP, or GIF and type an optional caption (e.g. "2026 meeting in November"). Large photos are resized in the browser (longest side 1920 px) before uploading.
  - **Edit a caption:** change the text next to the photo and press **Save**. A blank caption removes the grey bar.
  - **Delete a photo:** press **Delete**, then confirm. The image file is removed too.

### Storage

| What | Where |
| :--- | :--- |
| Image files | `data/gallery/` (random file names, served at `/gallery/<name>`) |
| Captions and order | `gallery_photos` table in `data/chess_hub.db` |

Both live in the bind-mounted `data/` folder, so photos survive `docker compose up -d --build`. To start the gallery over from the bundled photos, run `docker compose down`, delete `data/gallery/` and `data/chess_hub.db`, then start again.

### API

| Method & path | Access | Purpose |
| :--- | :--- | :--- |
| `GET /api/gallery` | Public | List photos `{id, caption, url, created_at}` in display order |
| `POST /api/gallery` | Officer | Upload `{image: <base64 data URL>, caption}` (max 8 MB image; the file's contents are checked to be a real image) |
| `PUT /api/gallery/<id>` | Officer | Update `{caption}` (max 200 characters) |
| `DELETE /api/gallery/<id>` | Officer | Delete the photo and its file |
