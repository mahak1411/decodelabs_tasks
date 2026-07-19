/* ==========================================================================
   Pulse — Interactivity layer, now wired to the real Pulse API
   (DecodeLabs Project 2) instead of hardcoded mock data.

   Data flow:
   - On load, fetch GET /api/instruments and render whatever comes back.
   - Sector filter + search still filter client-side for instant feedback.
   - Clicking the save/star button calls POST /api/instruments/:symbol/watch
     against the real backend, then re-renders from its response.
   - If the API is unreachable, the UI says so plainly instead of
     silently failing or showing stale data.
   ========================================================================== */

(function () {
  'use strict';

  // Change this if the backend is running somewhere other than localhost:3000
  const API_BASE = 'http://localhost:3000';

  const state = {
    sector: 'all',
    query: '',
    instruments: [], // populated from the API
  };

  /* ---------- Elements ---------- */
  const navToggle = document.getElementById('navToggle');
  const primaryNav = document.getElementById('primaryNav');
  const sectorFilters = document.getElementById('sectorFilters');
  const searchInput = document.getElementById('searchInput');
  const cardGrid = document.getElementById('cardGrid');
  const emptyState = document.getElementById('emptyState');
  const resultCount = document.getElementById('resultCount');
  const watchlistCount = document.getElementById('watchlistCount');
  const apiStatus = document.getElementById('apiStatus');

  /* ---------- Mobile nav toggle ---------- */
  navToggle.addEventListener('click', () => {
    const isOpen = primaryNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  primaryNav.addEventListener('click', (e) => {
    if (e.target.tagName === 'A' && primaryNav.classList.contains('is-open')) {
      primaryNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- Sector filter chips ---------- */
  sectorFilters.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;

    [...sectorFilters.querySelectorAll('.chip')].forEach((c) => {
      c.classList.remove('is-active');
      c.setAttribute('aria-pressed', 'false');
    });
    chip.classList.add('is-active');
    chip.setAttribute('aria-pressed', 'true');

    state.sector = chip.dataset.sector;
    renderList();
  });

  /* ---------- Live search ---------- */
  searchInput.addEventListener('input', (e) => {
    state.query = e.target.value.trim().toLowerCase();
    renderList();
  });

  /* ---------- API status banner ---------- */
  function setStatus(kind, message) {
    apiStatus.textContent = message;
    apiStatus.className = 'api-status ' + { loading: 'is-loading', live: 'is-live', error: 'is-error' }[kind];
  }

  /* ---------- Fetch instruments from the backend ---------- */
  async function loadInstruments() {
    setStatus('loading', 'Connecting to Pulse API…');
    try {
      const res = await fetch(`${API_BASE}/api/instruments`);
      if (!res.ok) throw new Error(`API responded with ${res.status}`);
      const data = await res.json();
      state.instruments = data.instruments;
      setStatus('live', `Live data from Pulse API — ${data.count} instrument${data.count === 1 ? '' : 's'}`);
      renderList();
    } catch (err) {
      setStatus(
        'error',
        `Couldn't reach the Pulse API at ${API_BASE}. Run "node server.js" in the backend folder, then reload this page.`
      );
      cardGrid.innerHTML = '';
      emptyState.hidden = false;
      emptyState.textContent = 'No data to show — the backend isn\u2019t reachable right now.';
      watchlistCount.textContent = '0 saved';
      resultCount.textContent = 'Showing 0 instruments';
    }
  }

  /* ---------- Card creation ---------- */
  function createCard(item) {
    const card = document.createElement('div');
    card.className = 'card';

    const isUp = item.changePct >= 0;
    const changeClass = isUp ? 'up' : 'down';
    const arrow = isUp ? '▲' : '▼';
    const isSaved = item.watched;

    card.innerHTML = `
      <div class="card-id">
        <span class="card-symbol">${item.symbol}</span>
        <span class="card-name">${item.name}</span>
      </div>
      <div class="card-figures">
        <span class="card-price">${formatPrice(item.price)}</span>
        <span class="card-change ${changeClass}">${arrow} ${Math.abs(item.changePct).toFixed(2)}%</span>
        <button class="card-save" aria-pressed="${isSaved}" aria-label="${isSaved ? 'Remove ' + item.name + ' from watchlist' : 'Add ' + item.name + ' to watchlist'}" data-symbol="${item.symbol}">
          ${isSaved ? '★' : '☆'}
        </button>
      </div>
    `;
    return card;
  }

  function formatPrice(price) {
    return Number(price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /* ---------- Save/unsave — a real API call, not local state ---------- */
  cardGrid.addEventListener('click', async (e) => {
    const btn = e.target.closest('.card-save');
    if (!btn) return;

    const symbol = btn.dataset.symbol;
    btn.disabled = true;

    try {
      const res = await fetch(`${API_BASE}/api/instruments/${symbol}/watch`, { method: 'POST' });
      if (!res.ok) throw new Error(`API responded with ${res.status}`);
      const data = await res.json();

      const item = state.instruments.find((i) => i.symbol === symbol);
      if (item) item.watched = data.instrument.watched;

      renderList();
    } catch (err) {
      setStatus('error', `Couldn't update ${symbol} — the API may be unreachable. Try again once it's running.`);
      btn.disabled = false;
    }
  });

  /* ---------- Render (client-side filter over API data) ---------- */
  function renderList() {
    const filtered = state.instruments.filter((item) => {
      const matchesSector = state.sector === 'all' || item.sector === state.sector;
      const matchesQuery =
        !state.query ||
        item.symbol.toLowerCase().includes(state.query) ||
        item.name.toLowerCase().includes(state.query);
      return matchesSector && matchesQuery;
    });

    cardGrid.innerHTML = '';
    filtered.forEach((item) => cardGrid.appendChild(createCard(item)));

    emptyState.hidden = filtered.length !== 0;
    if (filtered.length === 0) {
      emptyState.textContent = 'No instruments match that search. Try a different name or clear the filter.';
    }

    resultCount.textContent = state.query
      ? `${filtered.length} result${filtered.length === 1 ? '' : 's'} for "${state.query}"`
      : `Showing ${filtered.length} instrument${filtered.length === 1 ? '' : 's'}`;

    watchlistCount.textContent = `${state.instruments.filter((i) => i.watched).length} saved`;
  }

  loadInstruments();
})();
