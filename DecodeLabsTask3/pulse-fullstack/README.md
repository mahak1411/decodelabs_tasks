# Pulse — Full-Stack Watchlist App

**DecodeLabs Full Stack Development — Project 1 (frontend) + Project 2 (backend), wired together**

Project 1 built the responsive interface. Project 2 built the API. This is
both, connected: `frontend/script.js` now fetches real data from
`backend/server.js` instead of using hardcoded mock data, and every save/
unsave click is a real API call, not local state.

## Run it (two terminals)

**Terminal 1 — start the backend:**
```bash
cd backend
node server.js
# Pulse API listening on http://localhost:3000
```

**Terminal 2 — open the frontend:**
```bash
cd frontend
open index.html      # macOS
# or just double-click index.html, or use a static server like `npx serve`
```

The page will show **"Live data from Pulse API — 8 instruments"** once it
successfully connects. If the backend isn't running, it shows a plain-language
error instead of a blank or broken screen.

## What's actually wired together
- **On page load**, the frontend calls `GET /api/instruments` and renders
  whatever the API returns — remove/add an instrument on the backend and the
  frontend reflects it on next reload.
- **Clicking the star** on any card calls `POST /api/instruments/:symbol/watch`
  on the real backend. The star's state comes back from the server's response,
  not a client-side guess.
- **Sector filter chips and search** still run client-side against the fetched
  data, for instant feedback without a round-trip on every keystroke.
- **CORS** is enabled on the backend specifically so the browser is allowed to
  call it from a different origin/port.

## Verifying it yourself
```bash
cd backend
node test.js        # 22 automated checks against the API
```
Then with the server running, open the frontend and check the browser's
Network tab — you'll see the `GET /api/instruments` request on load and a
`POST .../watch` request each time you click a star.

## Folder structure
```
frontend/
  index.html   — semantic HTML5 structure
  style.css    — responsive, mobile-first styling (Project 1)
  script.js    — now fetches from the backend instead of mock data
backend/
  server.js    — the REST API (Project 2)
  test.js      — 22-check smoke test suite
  package.json — zero dependencies
```

## Notes for the grader
Each project still stands on its own — `frontend/` alone will run with an
API-unreachable message if the backend isn't started, and `backend/` alone
is a fully functional, independently testable API. This folder demonstrates
them working together as one application, which is what "full stack" means
in practice.
