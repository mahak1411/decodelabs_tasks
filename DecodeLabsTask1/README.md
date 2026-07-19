# Pulse — Responsive Watchlist Interface

**DecodeLabs Full Stack Development — Project 1: Responsive Frontend Interface**

## What this is
A mobile-first, responsive market-watchlist UI built with plain HTML, CSS, and JavaScript — no frameworks, per the project's mandate.

## How it meets the brief
- **Semantic HTML5**: `<header>`, `<nav>`, `<main>`, `<article>`, `<aside>`, `<footer>` used as actual landmarks, not generic `<div>`s.
- **Responsive, mobile-first layout**: base styles are single-column; `min-width` media queries add structure at **768px** (tablet) and **1024px** (desktop), exactly as specified.
- **CSS Grid for macro layout**, **Flexbox for micro-components** (nav bar, cards, chip rows, footer).
- **Fluid typography** via `clamp()` for the hero heading and section headings.
- **2025 palette applied literally**: Mocha Mousse (stability), Ethereal Blue (trust), Moonlit Grey (refinement) — plus a deepened Mocha and Blue variant used for text/buttons to keep contrast at a readable level.
- **Type pairing**: Montserrat for headlines, Open Sans for body, IBM Plex Mono for tabular price data (numbers line up, easier to scan).
- **Accessibility basics**: skip link, visible focus states, `aria-pressed`/`aria-expanded` on interactive controls, `aria-live` result count, `prefers-reduced-motion` respected on the ticker animation.
- **JavaScript (vanilla)**: mobile nav toggle, sector filter chips, live search, and a save/unsave watchlist state — all via event delegation, no dependencies.

## Files
```
index.html   — structure & content
style.css    — design tokens, layout, responsive rules
script.js    — filtering, search, save-state interactivity
```

## How to run
Open `index.html` directly in any browser — no build step, no server required.
Resize the window (or use dev tools device toolbar) to see the layout shift at 768px and 1024px.

## Notes
Data in `script.js` is mock data for demonstration — swap `INSTRUMENTS` for a real API response and the rendering logic keeps working unchanged.
