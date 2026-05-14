# Nexus Terminal — Real-Time Data Visualization Platform

A production-grade real-time crypto analytics dashboard built with **Vue 3**, **TypeScript**, **Pinia**, and **ECharts**.

---

## Live Demo
<!-- [https://YOUR_USERNAME.github.io/nexus-terminal/](https://YOUR_USERNAME.github.io/nexus-terminal/) -->

---

## Setup Instructions

```bash
# Install dependencies
npm install

# Start dev server (http://localhost:5173)
npm run dev

# Type-check + production build
npm run build

# Preview production build
npm run preview
```

**Requirements:** Node.js 18+

---

## Architecture

```
src/
├── types/
│   └── market.ts           # All TypeScript interfaces: Tick, MarketEvent, OHLCCandle,
│                           # ConnectionState, ChartType, TimeRange, SeverityFilter, Theme
├── composables/
│   └── useStream.ts        # Pure data generator: price random-walk, OHLC candles,
│                           # event generator, payload validation, sanitization helpers
├── stores/
│   └── market.ts           # Pinia store — single source of truth for all state,
│                           # computed derivations, streaming lifecycle, reconnect logic
├── utils/
│   ├── format.ts           # Pure formatting + sanitization: fmtPrice, fmtPct, fmtVolume, fmtMs, sanitizeString, sanitizeNumber
│   └── chartTheme.ts      # Theme-aware ECharts color helpers (tooltip, axis, grid)
├── components/
│   ├── AppHeader.vue       # Controls: time range, chart type, pause/resume, theme toggle, connection drop simulation
│   ├── MetricCard.vue      # Per-asset card with sparkline SVG + animated flash
│   ├── PriceChart.vue      # ECharts: area/line/candlestick/radar — switchable, click-to-inspect data points
│   ├── VolumeChart.vue     # ECharts bar: live volume per asset
│   ├── ChangeChart.vue     # ECharts bar: per-tick % change with zero baseline
│   ├── DetailPanel.vue     # Selected asset deep stats with skeleton loader
│   ├── ActivityFeed.vue    # Live event stream: search, severity filter, virtual scroll, infinite scroll, scroll-lock
│   ├── ToastNotifications  # Teleported CRITICAL event toasts
│   └── ConnectionBanner    # Error/reconnecting state banner
└── assets/
    └── main.css            # CSS custom properties, theme tokens (dark/light),
                            # responsive typography with clamp(), shared utilities
```

---

## State Management Strategy

**Pinia** (Composition API store) was chosen over the spec-suggested alternatives for these reasons:

| Tool | Why not chosen |
|---|---|
| Zustand | React-only — not compatible with Vue 3 |
| Redux Toolkit | Vue community has moved away from Redux patterns; Vuex/Pinia are idiomatic |
| TanStack Query | Optimized for server/async data fetching — our data is locally generated via streaming, not HTTP requests |
| RxJS | Powerful but heavyweight for this use case; Vue's reactivity system handles reactive streams natively |

**Pinia was chosen because:**
- First-class Vue 3 + TypeScript support with full type inference
- Composition API store matches our `<script setup>` component style
- Lightweight (~1kb) with no boilerplate
- DevTools integration out of the box
- Computed getters are automatically memoized — critical for our 500ms streaming updates

**Store design decisions:**
- All streaming state (`history`, `events`, `candles`) lives in the store — zero component-owned data
- All derived data (`chartData`, `volumeData`, `radarData`, `filteredEvents`) are `computed()` — memoized, never recomputed unless dependencies change
- Components are purely presentational: read store state, dispatch store actions, render

---

## Rendering Optimization Decisions

| Technique | Where | Why |
|---|---|---|
| `animation: false` on all ECharts | `PriceChart`, `VolumeChart`, `ChangeChart` | Eliminates interpolation flicker on every 500ms update |
| `computed()` for all derived data | Pinia store | Vue memoizes these — only recomputes when `history` or `activeDatasets` change |
| `history.shift()` bounded array | Store `pushTick()` | Constant memory — never exceeds `MAX_HISTORY = 360` ticks |
| `throttle()` on state writes | `pushTick` in store | Prevents burst updates from flooding the reactivity system |
| ECharts `autoresize` | All charts | Handles responsive resize without `ResizeObserver` boilerplate |
| Virtual scroll + pagination | `ActivityFeed` | Only renders 40 DOM nodes at a time regardless of event count |
| `TransitionGroup` on feed | `ActivityFeed` | CSS-only entry animation — no JS animation overhead |
| Price/vol state outside Vue | `useStream.ts` module scope | Generator state is plain JS — mutating it doesn't trigger reactivity |
| `isAnimationActive={false}` | All charts | Already covered by ECharts `animation: false` |
| `watch()` for theme | Store | Single `data-theme` attribute write, CSS vars do the rest |
| `ResizeObserver` on layout container | App.vue | Forces ECharts to re-measure when CSS grid reflows at breakpoints — no manual refresh needed |

**UI/UX Section**

- Mobile header collapses all controls into a dropdown for usability on small screens
- Toast notifications positioned at bottom on mobile for thumb-friendly visibility
- Custom favicon added for production-grade browser tab appearance

---

## Data Streaming Approach

**Method:** Mocked streaming generator (accepted approach per spec)

**Why not WebSocket/SSE:** No backend required — the generator produces statistically realistic market data without infrastructure.

**Price model (random walk with mean reversion):**
```
price[t] = price[t-1] × (1 + drift + shock)

drift  ~ Uniform(-0.003, +0.003)   per tick  [normal market movement]
shock  ~ Uniform(-0.011, +0.011)   2.5% chance per tick  [news/whale event]
floor  = BASE_PRICE × 0.5          [prevents prices going to zero]
```

**Volume model:**
```
vol[t] = vol[t-1] × Uniform(0.97, 1.03)   [mean-reverting random walk]
floor  = 1,000,000                          [minimum realistic volume]
```

**Event generation:**
- 40% probability per tick
- Severity weighted: INFO (43%) > WARN (29%) > ALERT (14%) > CRITICAL (14%)
- Events are tied to actual price data — spikes above 1% generate ALERT events
- Four event types: `transaction`, `alert`, `metric`, `log`

**OHLC Candles:**
- Pre-generated 60 candles of historical data on init
- Candle state (open/high/low) tracked per tick
- `flushCandle()` called every 60s to append completed candle to store

**Reconnect strategy (exponential backoff):**
```
backoff = min(1000ms × 2^retryCount, 30000ms)
retries = 0 → 1s, 1 → 2s, 2 → 4s, 3 → 8s, 4 → 16s, 5 → max
```
**Time range** Time ranges (1M/5M/1H) filter history by real elapsed milliseconds (Date.now() - tick.ts), not tick count — ensuring accuracy regardless of tick rate variations.

---

## Security & Stability

| Measure | Implementation |
|---|---|
| Data sanitization | `sanitizeString()` strips `<>&"'` — prevents XSS from any external data |
| Numeric validation | `sanitizeNumber()` rejects `NaN`, `Infinity`, non-numeric values |
| Payload schema validation | `validateTick()` type-guards incoming data before writing to store |
| Memory leak prevention | `history` capped at 360, `events` capped at 500, all intervals cleared in `cleanup()` |
| No unsafe DOM injection | Zero `v-html`, zero `innerHTML` — all content via Vue template binding |
| Rate limiting | `throttle()` on `pushTick` — max one state write per 100ms regardless of tick rate |
| Listener cleanup | `onUnmounted` calls `store.cleanup()` + removes `keydown` listener |
| Null safety | All formatters handle `null`/`undefined`/`NaN` with safe fallbacks |

---

## Trade-offs Made

| Decision | Trade-off | Reason |
|---|---|---|
| Mocked generator over WebSocket | No real market data | Removes backend dependency; spec explicitly accepts this |
| ECharts over D3 | Less customizable | Better Vue integration, built-in responsiveness, declarative API |
| Pinia over Vuex | Vuex has more ecosystem plugins | Vuex 5 is being deprecated in favour of Pinia |
| `setInterval` over `requestAnimationFrame` | Not frame-rate synced | 500ms data frequency doesn't need frame precision |
| Virtual scroll over full virtualization library | Less robust edge cases | Avoids `vue-virtual-scroller` dependency; 40-item pages are sufficient |
| CSS custom properties for theming | IE11 incompatible | All modern browsers support it; IE11 is end-of-life |
| `clamp()` for typography | IE11 incompatible | Same as above — modern-only target |
| Candles pre-generated on init | Not truly streaming candles | Real candle streaming requires 1-min interval — simulated here with 60s flush |

---

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Pause / Resume stream |
| `T` | Toggle dark / light theme |
| `1` | Time range: Live |
| `2` | Time range: 1 minute |
| `3` | Time range: 5 minutes |
| `4` | Time range: 1 hour |
| `A` | Chart type: Area |
| `L` | Chart type: Line |
| `C` | Chart type: Candlestick |
| `R` | Chart type: Radar |
| `Esc` | Clear inspected data point |
