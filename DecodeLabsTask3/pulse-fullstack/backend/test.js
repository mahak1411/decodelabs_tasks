/* ==========================================================================
   Smoke test for Pulse API — exercises every endpoint, including the
   validation and error paths, and prints a pass/fail summary.
   Run with: node test.js   (starts its own server instance on port 3999)
   ========================================================================== */

process.env.PORT = 3999;
const BASE = 'http://localhost:3999';
const server = require('./server.js');

let passed = 0;
let failed = 0;

function check(label, condition) {
  if (condition) {
    passed += 1;
    console.log(`  \x1b[32m✓\x1b[0m ${label}`);
  } else {
    failed += 1;
    console.log(`  \x1b[31m✗\x1b[0m ${label}`);
  }
}

async function run() {
  console.log('Pulse API — smoke test\n');

  // 1. GET /api/instruments — list all
  {
    const res = await fetch(`${BASE}/api/instruments`);
    const data = await res.json();
    check('GET /api/instruments → 200', res.status === 200);
    check('GET /api/instruments → returns an array', Array.isArray(data.instruments));
  }

  // 2. GET /api/instruments?sector=crypto — filter
  {
    const res = await fetch(`${BASE}/api/instruments?sector=crypto`);
    const data = await res.json();
    check('GET ?sector=crypto → only crypto rows', data.instruments.every((i) => i.sector === 'crypto'));
  }

  // 3. GET /api/instruments?sector=bogus — invalid filter
  {
    const res = await fetch(`${BASE}/api/instruments?sector=bogus`);
    check('GET ?sector=bogus → 400', res.status === 400);
  }

  // 4. GET /api/instruments/BTC — existing resource
  {
    const res = await fetch(`${BASE}/api/instruments/BTC`);
    const data = await res.json();
    check('GET /api/instruments/BTC → 200', res.status === 200);
    check('GET /api/instruments/BTC → correct symbol', data.instrument?.symbol === 'BTC');
  }

  // 5. GET /api/instruments/NOPE — missing resource
  {
    const res = await fetch(`${BASE}/api/instruments/NOPE`);
    check('GET /api/instruments/NOPE → 404', res.status === 404);
  }

  // 6. POST /api/instruments — valid creation
  {
    const res = await fetch(`${BASE}/api/instruments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol: 'INFY', name: 'Infosys', sector: 'equity', price: 1489.75 }),
    });
    const data = await res.json();
    check('POST valid instrument → 201', res.status === 201);
    check('POST valid instrument → Location header set', !!res.headers.get('location'));
    check('POST valid instrument → echoes new resource', data.instrument?.symbol === 'INFY');
    check('POST valid instrument → changePct defaults to 0', data.instrument?.changePct === 0);
  }

  // 7. POST /api/instruments — duplicate symbol
  {
    const res = await fetch(`${BASE}/api/instruments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol: 'INFY', name: 'Infosys', sector: 'equity', price: 1500 }),
    });
    check('POST duplicate symbol → 409', res.status === 409);
  }

  // 8. POST /api/instruments — invalid payload (missing fields, bad price)
  {
    const res = await fetch(`${BASE}/api/instruments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol: 'bad-symbol!', price: -5 }),
    });
    const data = await res.json();
    check('POST invalid payload → 400', res.status === 400);
    check('POST invalid payload → lists validation errors', Array.isArray(data.error?.details) && data.error.details.length > 0);
  }

  // 9. POST /api/instruments — malformed JSON body
  {
    const res = await fetch(`${BASE}/api/instruments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not valid json',
    });
    check('POST malformed JSON → 400', res.status === 400);
  }

  // 10. PUT /api/instruments/INFY — partial update
  {
    const res = await fetch(`${BASE}/api/instruments/INFY`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1510.2 }),
    });
    const data = await res.json();
    check('PUT partial update → 200', res.status === 200);
    check('PUT partial update → price changed', data.instrument?.price === 1510.2);
  }

  // 11. POST /api/instruments/INFY/watch — toggle
  {
    const res1 = await fetch(`${BASE}/api/instruments/INFY/watch`, { method: 'POST' });
    const data1 = await res1.json();
    const res2 = await fetch(`${BASE}/api/instruments/INFY/watch`, { method: 'POST' });
    const data2 = await res2.json();
    check('POST /watch toggles true→false', data1.instrument.watched === true && data2.instrument.watched === false);
  }

  // 12. DELETE /api/instruments/INFY
  {
    const res = await fetch(`${BASE}/api/instruments/INFY`, { method: 'DELETE' });
    check('DELETE existing instrument → 204', res.status === 204);

    const check2 = await fetch(`${BASE}/api/instruments/INFY`);
    check('GET after DELETE → 404', check2.status === 404);
  }

  // 13. Wrong method on a collection route
  {
    const res = await fetch(`${BASE}/api/instruments`, { method: 'DELETE' });
    check('DELETE /api/instruments (collection) → 405', res.status === 405);
  }

  // 14. Unknown route
  {
    const res = await fetch(`${BASE}/api/nonsense`);
    check('GET /api/nonsense → 404', res.status === 404);
  }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  server.close(() => process.exit(failed > 0 ? 1 : 0));
}

run().catch((err) => {
  console.error('Test run crashed:', err);
  server.close(() => process.exit(1));
});
