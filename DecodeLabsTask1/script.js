/* ==========================================================================
   Pulse — Interactivity layer
   Vanilla JS only: mobile nav toggle, sector filtering, live search,
   and a small saved-watchlist state kept in memory.
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- Mock instrument data ---------- */
  const INSTRUMENTS = [
    { symbol: 'RELI', name: 'Reliance Industries', sector: 'equity', price: '2,945.10', changePct: 1.24, up: true },
    { symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'equity', price: '3,812.55', changePct: 0.42, up: true },
    { symbol: 'HDFCB', name: 'HDFC Bank', sector: 'equity', price: '1,652.30', changePct: -0.31, up: false },
    { symbol: 'GOLD', name: 'Gold (10g)', sector: 'commodity', price: '71,240', changePct: 1.10, up: true },
    { symbol: 'CRUDE', name: 'Crude Oil (barrel)', sector: 'commodity', price: '6,140', changePct: -0.87, up: false },
    { symbol: 'BTC', name: 'Bitcoin', sector: 'crypto', price: '58,120.00', changePct: 2.65, up: true },
    { symbol: 'ETH', name: 'Ethereum', sector: 'crypto', price: '3,210.40', changePct: -1.08, up: false },
    { symbol: 'USDINR', name: 'US Dollar / Indian Rupee', sector: 'fx', price: '83.42', changePct: -0.05, up: false },
    { symbol: 'EURINR', name: 'Euro / Indian Rupee', sector: 'fx', price: '90.71', changePct: 0.18, up: true },
    { symbol: 'INFY', name: 'Infosys', sector: 'equity', price: '1,489.75', changePct: 0.66, up: true },
  ];

  const state = {
    sector: 'all',
    query: '',
    saved: new Set(['RELI', 'BTC']), // a couple pre-saved so the page isn't empty on load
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

  /* ---------- Mobile nav toggle ---------- */
  navToggle.addEventListener('click', () => {
    const isOpen = primaryNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  // Close mobile nav when a link is chosen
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
    render();
  });

  /* ---------- Live search ---------- */
  searchInput.addEventListener('input', (e) => {
    state.query = e.target.value.trim().toLowerCase();
    render();
  });

  /* ---------- Card creation ---------- */
  function createCard(item) {
    const card = document.createElement('div');
    card.className = 'card';

    const isSaved = state.saved.has(item.symbol);
    const changeClass = item.up ? 'up' : 'down';
    const arrow = item.up ? '▲' : '▼';

    card.innerHTML = `
      <div class="card-id">
        <span class="card-symbol">${item.symbol}</span>
        <span class="card-name">${item.name}</span>
      </div>
      <div class="card-figures">
        <span class="card-price">${item.price}</span>
        <span class="card-change ${changeClass}">${arrow} ${Math.abs(item.changePct).toFixed(2)}%</span>
        <button class="card-save" aria-pressed="${isSaved}" aria-label="${isSaved ? 'Remove ' + item.name + ' from watchlist' : 'Add ' + item.name + ' to watchlist'}" data-symbol="${item.symbol}">
          ${isSaved ? '★' : '☆'}
        </button>
      </div>
    `;
    return card;
  }

  /* ---------- Save/unsave handler (event delegation) ---------- */
  cardGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.card-save');
    if (!btn) return;

    const symbol = btn.dataset.symbol;
    if (state.saved.has(symbol)) {
      state.saved.delete(symbol);
    } else {
      state.saved.add(symbol);
    }
    render();
  });

  /* ---------- Render ---------- */
  function render() {
    const filtered = INSTRUMENTS.filter((item) => {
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
    resultCount.textContent = state.query
      ? `${filtered.length} result${filtered.length === 1 ? '' : 's'} for "${state.query}"`
      : `Showing ${filtered.length} instrument${filtered.length === 1 ? '' : 's'}`;

    watchlistCount.textContent = `${state.saved.size} saved`;
  }

  render();
})();
