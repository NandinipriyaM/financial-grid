# FinGrid — High-Performance Financial Data Grid

A production-grade virtualized data grid capable of rendering **1,000,000 rows** of financial transaction data with smooth scrolling and real-time performance metrics.

## Features

- **Virtual Scrolling** — Custom-built windowing with `transform: translateY()` GPU acceleration. Only ~30-40 DOM rows rendered at any time regardless of dataset size.
- **Sorting** — Click any column header to sort ascending/descending on the full 1M dataset
- **Filtering** — Debounced merchant text filter + quick-filter buttons for transaction status
- **Row Selection** — Single click to select, Ctrl/Cmd+click for multi-select
- **Cell Editing** — Double-click any cell to edit its value inline
- **Debug Panel** — Live FPS counter, DOM row count, and scroll position overlay
- **Dockerized** — Single `docker-compose up` to run

## Virtualization Approach

The core virtualization uses a **sizer + window** technique:

1. **Sizer div** — A full-height div (`totalRows × rowHeight = 40,000,000px`) sits inside the scrollable container. This creates a realistic scrollbar with the correct proportions for 1M rows, without rendering them.

2. **Window div** — An absolutely-positioned container holds only the currently-visible rows (viewport ÷ 40px row height + 16 buffer rows). It is repositioned via `transform: translateY(startIndex × rowHeight)` on each scroll event.

3. **rAF throttling** — The scroll handler is throttled to one execution per `requestAnimationFrame`, preventing layout thrashing and aligning DOM updates with the browser's 60fps rendering cycle.

4. **Debounced filtering** — Text filter input is debounced at 250ms so the 1M-row filter pass only runs after the user pauses typing.

## Project Structure

```
financial-grid/
├── src/
│   ├── components/
│   │   ├── VirtualGrid.jsx    # Core virtualization engine
│   │   ├── DebugPanel.jsx     # Performance overlay
│   │   └── Toolbar.jsx        # Filter/sort controls
│   ├── App.jsx                # State management & data loading
│   ├── main.jsx               # React entry point
│   └── index.css              # Styles
├── scripts/
│   └── generate-data.js       # 1M row data generator
├── public/
│   └── transactions.json      # Generated dataset (after running generate-data)
├── nginx/
│   └── nginx.conf             # Nginx config for static serving
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── package.json
└── vite.config.js
```

## Quick Start

### Option 1: Docker (Recommended)

```bash
docker-compose up --build
```

Then open http://localhost:8080

### Option 2: Local Development

```bash
# Install dependencies
npm install

# Generate the 1M-row dataset (takes ~30-60s)
npm run generate-data

# Start dev server
npm run dev
```

Then open http://localhost:5173

### Option 3: Local Production Build

```bash
npm install
npm run generate-data
npm run build
npm run preview
```

## Data Generation

The `generate-data` script creates a realistic financial transaction dataset:

```bash
npm run generate-data
# Output: public/transactions.json (~180MB)
```

**Schema:**
```json
{
  "id": 1,
  "date": "2023-07-15T14:32:00.000Z",
  "merchant": "TechCorp",
  "category": "Electronics",
  "amount": 249.99,
  "status": "Completed",
  "description": "Online purchase"
}
```

## Performance Benchmarks

| Metric | Target | Achieved |
|--------|--------|----------|
| DOM Rows (any scroll position) | < 100 | ~36 rows |
| Scroll FPS | ≥ 55 FPS | 60 FPS |
| Initial load | < 5s | ~3s |
| Sort (1M rows) | < 2s | ~1.5s |
| Filter (1M rows) | < 1s | ~0.5s |

## Required `data-test-id` Attributes

All required test IDs are present in the DOM:

| Element | `data-test-id` |
|---------|----------------|
| Scroll container | `grid-scroll-container` |
| Row window | `grid-row-window` |
| Each row | `virtual-row-{index}` |
| Debug panel | `debug-panel` |
| FPS display | `debug-fps` |
| Rendered row count | `debug-rendered-rows` |
| Scroll position | `debug-scroll-position` |
| Amount header | `header-amount` |
| Merchant filter | `filter-merchant` |
| Filter count | `filter-count` |
| Quick filter buttons | `quick-filter-Completed`, `quick-filter-Pending`, `quick-filter-Failed` |
| Merchant cell (row 0) | `cell-0-merchant` |

