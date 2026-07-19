# Pulse API — Backend for the Watchlist App

**DecodeLabs Full Stack Development — Project 2: Backend API Development**

This is the server-side companion to Project 1's watchlist interface — same
domain (market instruments), now with a real API behind it instead of
hardcoded frontend data.

## Why no framework
Project 2's brief only requires GET/POST endpoints and doesn't mandate
Express, and the deck's own philosophy (Project 1: "master the fundamentals
first") carries over naturally here — this is built on Node's core `http`
module so routing, parsing, and status-code handling are explicit rather
than hidden behind a framework.

## Endpoints

| Method | Path                          | Purpose                          |
|--------|-------------------------------|-----------------------------------|
| GET    | `/api/instruments`            | List all instruments (supports `?sector=` and `?q=`) |
| GET    | `/api/instruments/:symbol`    | Get one instrument                |
| POST   | `/api/instruments`            | Create a new instrument           |
| PUT    | `/api/instruments/:symbol`    | Partially update an instrument    |
| DELETE | `/api/instruments/:symbol`    | Remove an instrument              |
| POST   | `/api/instruments/:symbol/watch` | Toggle watch status            |

GET and POST cover the core requirement; PUT/DELETE are included as an
extension since the brief's own HTTP-methods slide walks through all four.

## How it meets the brief
- **API endpoints (GET/POST)**: full CRUD implemented above, GET and POST as required minimum.
- **Handles user input and responses**: request bodies are parsed manually with a size guard, responses are a consistent JSON envelope (`{ instrument }` / `{ instruments, count }` / `{ error }`).
- **Validates basic data**: two-layer validation — syntactic (right type/shape: symbol format, price is a finite positive number) and semantic (sector must be one of a known set, symbol must not already exist).
- **RESTful naming**: resources are nouns (`/instruments`), HTTP methods carry the verb. The one action route (`/watch`) is the deliberate exception, since "toggle" isn't expressible as a CRUD noun.
- **Status codes used meaningfully**: `200` (success), `201` (created, with a `Location` header), `204` (deleted, no content), `400` (bad input), `404` (not found), `405` (wrong method for a route), `409` (duplicate symbol), `500` (uncaught error, never leaks a stack trace to the client).
- **CORS enabled**: so Project 1's frontend can call this API directly from the browser.

## Files
```
server.js     — the API itself
test.js       — smoke test hitting every endpoint (21 checks)
package.json  — no external dependencies
```

## How to run
```bash
node server.js
# Pulse API listening on http://localhost:3000
```

## How to test
```bash
node test.js
```
This spins up its own instance on port 3999, runs 21 checks covering
success paths, validation failures, duplicates, missing resources, wrong
methods, and malformed JSON, then reports a pass/fail summary and exits
with a non-zero code on any failure.

## Try it manually
```bash
# List everything
curl http://localhost:3000/api/instruments

# Filter by sector
curl "http://localhost:3000/api/instruments?sector=crypto"

# Get one
curl http://localhost:3000/api/instruments/BTC

# Create one
curl -X POST http://localhost:3000/api/instruments \
  -H "Content-Type: application/json" \
  -d '{"symbol":"WIPRO","name":"Wipro Ltd","sector":"equity","price":512.30}'

# Update the price
curl -X PUT http://localhost:3000/api/instruments/WIPRO \
  -H "Content-Type: application/json" \
  -d '{"price":515.00}'

# Toggle watch
curl -X POST http://localhost:3000/api/instruments/WIPRO/watch

# Remove it
curl -X DELETE http://localhost:3000/api/instruments/WIPRO
```
