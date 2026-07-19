/* ==========================================================================
   Pulse API — Backend for the Watchlist app
   DecodeLabs Full Stack Development — Project 2: Backend API Development

   Built on Node's core `http` module only — no Express, no dependencies —
   so every part of the request/response cycle is explicit: routing,
   parsing, validation, and status codes are all hand-rolled on purpose.
   ========================================================================== */

const http = require('http');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;

/* --------------------------------------------------------------------------
   In-memory "database". A real app would swap this for Postgres/Mongo/etc,
   but the API contract below would not need to change.
   -------------------------------------------------------------------------- */
let instruments = [
  { symbol: 'RELI',   name: 'Reliance Industries',        sector: 'equity',    price: 2945.10,  changePct: 1.24,  watched: true },
  { symbol: 'TCS',    name: 'Tata Consultancy Services',  sector: 'equity',    price: 3812.55,  changePct: 0.42,  watched: false },
  { symbol: 'HDFCB',  name: 'HDFC Bank',                  sector: 'equity',    price: 1652.30,  changePct: -0.31, watched: false },
  { symbol: 'GOLD',   name: 'Gold (10g)',                 sector: 'commodity', price: 71240,    changePct: 1.10,  watched: false },
  { symbol: 'CRUDE',  name: 'Crude Oil (barrel)',         sector: 'commodity', price: 6140,     changePct: -0.87, watched: false },
  { symbol: 'BTC',    name: 'Bitcoin',                    sector: 'crypto',    price: 58120.00, changePct: 2.65,  watched: true },
  { symbol: 'ETH',    name: 'Ethereum',                   sector: 'crypto',    price: 3210.40,  changePct: -1.08, watched: false },
  { symbol: 'USDINR', name: 'US Dollar / Indian Rupee',   sector: 'fx',        price: 83.42,     changePct: -0.05, watched: false },
];

const SECTORS = ['equity', 'commodity', 'crypto', 'fx'];

/* --------------------------------------------------------------------------
   Response helpers — every response is a consistent JSON envelope so
   clients never have to guess the shape.
   -------------------------------------------------------------------------- */
function sendJSON(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    // Bridging the gap: allow the Project 1 frontend (served from a
    // different origin/port) to call this API directly from the browser.
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function sendError(res, statusCode, code, message, details) {
  sendJSON(res, statusCode, {
    error: { code, message, ...(details ? { details } : {}) },
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    const LIMIT = 1e6; // 1MB guard against oversized payloads

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > LIMIT) {
        reject({ status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds 1MB.' });
        req.destroy();
        return;
      }
      raw += chunk;
    });

    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject({ status: 400, code: 'INVALID_JSON', message: 'Request body is not valid JSON.' });
      }
    });

    req.on('error', () => {
      reject({ status: 400, code: 'BODY_READ_ERROR', message: 'Could not read request body.' });
    });
  });
}

/* --------------------------------------------------------------------------
   Validation — "never trust the client". Two layers, same as the brief:
   syntactic (right type, right shape) and semantic (right value, makes sense).
   -------------------------------------------------------------------------- */
function validateInstrumentPayload(body, { partial = false } = {}) {
  const errors = [];

  const need = (field) => !partial || Object.prototype.hasOwnProperty.call(body, field);

  if (need('symbol')) {
    if (typeof body.symbol !== 'string' || !/^[A-Z0-9]{1,10}$/.test(body.symbol || '')) {
      errors.push('symbol must be 1-10 uppercase letters/numbers, e.g. "INFY".');
    }
  }
  if (need('name')) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2) {
      errors.push('name must be a string of at least 2 characters.');
    }
  }
  if (need('sector')) {
    if (!SECTORS.includes(body.sector)) {
      errors.push(`sector must be one of: ${SECTORS.join(', ')}.`);
    }
  }
  if (need('price')) {
    if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price <= 0) {
      errors.push('price must be a positive number.');
    }
  }
  if (Object.prototype.hasOwnProperty.call(body, 'changePct')) {
    if (typeof body.changePct !== 'number' || !Number.isFinite(body.changePct)) {
      errors.push('changePct must be a number when provided.');
    }
  }

  return errors;
}

/* --------------------------------------------------------------------------
   Route handlers
   -------------------------------------------------------------------------- */

// GET /api/instruments  (?sector=equity&q=rel)
function listInstruments(req, res, query) {
  let result = instruments;

  const sector = query.get('sector');
  if (sector) {
    if (!SECTORS.includes(sector)) {
      return sendError(res, 400, 'INVALID_SECTOR', `sector must be one of: ${SECTORS.join(', ')}.`);
    }
    result = result.filter((i) => i.sector === sector);
  }

  const q = query.get('q');
  if (q) {
    const needle = q.toLowerCase();
    result = result.filter(
      (i) => i.symbol.toLowerCase().includes(needle) || i.name.toLowerCase().includes(needle)
    );
  }

  sendJSON(res, 200, { count: result.length, instruments: result });
}

// GET /api/instruments/:symbol
function getInstrument(req, res, symbol) {
  const item = instruments.find((i) => i.symbol === symbol);
  if (!item) {
    return sendError(res, 404, 'NOT_FOUND', `No instrument with symbol "${symbol}".`);
  }
  sendJSON(res, 200, { instrument: item });
}

// POST /api/instruments
async function createInstrument(req, res) {
  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    return sendError(res, err.status || 400, err.code || 'BAD_REQUEST', err.message);
  }

  const errors = validateInstrumentPayload(body);
  if (errors.length) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'One or more fields are invalid.', errors);
  }

  const symbol = body.symbol.toUpperCase();
  if (instruments.some((i) => i.symbol === symbol)) {
    return sendError(res, 409, 'CONFLICT', `An instrument with symbol "${symbol}" already exists.`);
  }

  const newItem = {
    symbol,
    name: body.name.trim(),
    sector: body.sector,
    price: body.price,
    changePct: typeof body.changePct === 'number' ? body.changePct : 0,
    watched: false,
  };
  instruments.push(newItem);

  res.setHeader('Location', `/api/instruments/${symbol}`);
  sendJSON(res, 201, { instrument: newItem });
}

// PUT /api/instruments/:symbol  (partial update: name/sector/price)
async function updateInstrument(req, res, symbol) {
  const item = instruments.find((i) => i.symbol === symbol);
  if (!item) {
    return sendError(res, 404, 'NOT_FOUND', `No instrument with symbol "${symbol}".`);
  }

  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    return sendError(res, err.status || 400, err.code || 'BAD_REQUEST', err.message);
  }

  const errors = validateInstrumentPayload(body, { partial: true });
  if (errors.length) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'One or more fields are invalid.', errors);
  }

  if (body.name !== undefined) item.name = body.name.trim();
  if (body.sector !== undefined) item.sector = body.sector;
  if (body.price !== undefined) item.price = body.price;
  if (body.changePct !== undefined) item.changePct = body.changePct;

  sendJSON(res, 200, { instrument: item });
}

// POST /api/instruments/:symbol/watch  (toggle watch state — an action, not a pure resource)
function toggleWatch(req, res, symbol) {
  const item = instruments.find((i) => i.symbol === symbol);
  if (!item) {
    return sendError(res, 404, 'NOT_FOUND', `No instrument with symbol "${symbol}".`);
  }
  item.watched = !item.watched;
  sendJSON(res, 200, { instrument: item });
}

// DELETE /api/instruments/:symbol
function deleteInstrument(req, res, symbol) {
  const index = instruments.findIndex((i) => i.symbol === symbol);
  if (index === -1) {
    return sendError(res, 404, 'NOT_FOUND', `No instrument with symbol "${symbol}".`);
  }
  instruments.splice(index, 1);
  res.writeHead(204, {
    'Access-Control-Allow-Origin': '*',
  });
  res.end();
}

/* --------------------------------------------------------------------------
   Router — resources are nouns, methods are verbs (per the brief's
   RESTful naming rule). No verbs in the URLs except the one true
   action endpoint (/watch), which isn't expressible as a CRUD noun.
   -------------------------------------------------------------------------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const parts = url.pathname.split('/').filter(Boolean); // e.g. ['api','instruments','BTC']

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  try {
    // GET /  — tiny root health/info route
    if (parts.length === 0 && req.method === 'GET') {
      return sendJSON(res, 200, {
        name: 'Pulse API',
        status: 'ok',
        endpoints: [
          'GET    /api/instruments',
          'GET    /api/instruments/:symbol',
          'POST   /api/instruments',
          'PUT    /api/instruments/:symbol',
          'DELETE /api/instruments/:symbol',
          'POST   /api/instruments/:symbol/watch',
        ],
      });
    }

    if (parts[0] !== 'api' || parts[1] !== 'instruments') {
      return sendError(res, 404, 'NOT_FOUND', `No route for ${req.method} ${url.pathname}.`);
    }

    // /api/instruments
    if (parts.length === 2) {
      if (req.method === 'GET') return listInstruments(req, res, url.searchParams);
      if (req.method === 'POST') return await createInstrument(req, res);
      return sendError(res, 405, 'METHOD_NOT_ALLOWED', `${req.method} not allowed on /api/instruments.`);
    }

    // /api/instruments/:symbol
    if (parts.length === 3) {
      const symbol = decodeURIComponent(parts[2]).toUpperCase();
      if (req.method === 'GET') return getInstrument(req, res, symbol);
      if (req.method === 'PUT') return await updateInstrument(req, res, symbol);
      if (req.method === 'DELETE') return deleteInstrument(req, res, symbol);
      return sendError(res, 405, 'METHOD_NOT_ALLOWED', `${req.method} not allowed on /api/instruments/:symbol.`);
    }

    // /api/instruments/:symbol/watch
    if (parts.length === 4 && parts[3] === 'watch') {
      const symbol = decodeURIComponent(parts[2]).toUpperCase();
      if (req.method === 'POST') return toggleWatch(req, res, symbol);
      return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Only POST is allowed on /watch.');
    }

    return sendError(res, 404, 'NOT_FOUND', `No route for ${req.method} ${url.pathname}.`);
  } catch (err) {
    // Gatekeeper rule of last resort — an uncaught error never leaks
    // a stack trace to the client, it becomes a clean 500.
    console.error(err);
    sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong on the server.');
  }
});

server.listen(PORT, () => {
  console.log(`Pulse API listening on http://localhost:${PORT}`);
});

module.exports = server;
