# Mini Checkout & Playwright Browser Test Suite

A zero-build, single-page checkout web application (`index.html`, `styles.css`, `app.js`) paired with a Playwright end-to-end test suite (`tests/checkout.spec.js`) and risk-based test documentation.

## Project Structure

```text
.
├── index.html             # Semantic checkout UI
├── styles.css             # Clean, accessible styling
├── app.js                 # Integer-cent cart math, validation, immutable snapshot & lock
├── package.json           # Playwright devDependency & scripts
├── playwright.config.js   # Chromium project + auto-managed local webServer
├── tests/
│   └── checkout.spec.js   # Automated Playwright customer-journey & validation tests
├── TEST_PLAN.md           # Risk-prioritized test plan & idempotency notes
├── TEST_RESULTS.md        # Automated Playwright output & manual test log
└── README.md              # Setup, run instructions, and known limitations
```

## Prerequisites

- **Node.js** (v18+ recommended; tested on Node v24.19.0)
- **npm**

## Setup & Installation

Install project dependencies and the Playwright Chromium browser binary:

```bash
npm install
npx playwright install chromium
```

## Running the App Manually

Because the app is zero-build vanilla HTML/CSS/JS, you can serve the project root with any lightweight static server:

Using Node (`serve`):

```bash
npx serve -l 4173 .
```

Or using Python:

```bash
python -m http.server 4173
```

Then open `http://127.0.0.1:4173` (or `http://localhost:4173`) in your browser.

## Running the Automated Playwright Tests

`playwright.config.js` includes a `webServer` configuration that automatically starts and stops the local HTTP server on `http://127.0.0.1:4173`, so you do not need to start a server separately:

```bash
npx playwright test
```

To run in headed mode:

```bash
npx playwright test --headed
```

To open the generated HTML test report:

```bash
npx playwright show-report
```

## Validation Rules

- **Cart:** At least one item is required before placing an order.
- **Customer Name:** Must be non-empty after trimming whitespace and contain at least one alphabetic character (rejects `""`, `"   "`, `"0"`, `"12345"`; accepts `"Priya"`, `"Sathiya Priya"`, `"Ravi123"`). Invalid submissions show `"Please enter a valid customer name."` and preserve both the cart and entered input.

## Known Technical Limitations

1. **Client-Side Duplicate-Submit Lock vs. Server-Side Idempotency:**
   - On the first valid submit, the app immediately sets `isOrderPlaced = true`, freezes an immutable `confirmedOrder` snapshot, and disables the `Place Order` button.
   - Because there is **no backend server, database, or payment API**, this guarantees single-confirmation behavior **only within the current browser session**. Reloading the page, opening a new tab, or switching devices clears client memory and allows a new submission. Production payment-grade idempotency requires server-generated idempotency keys and backend state enforcement.
2. **Client-Only Reference IDs:**
   - Order reference IDs (`ORD-XXXXXX`) are generated client-side in memory and are not persisted across reloads.
