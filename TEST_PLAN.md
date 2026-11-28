# Risk-Based Test Plan — Mini Checkout

## 1. Test Strategy & Scope
This test plan prioritizes checkout risks by **customer and revenue impact** rather than treating all UI elements equally. Because the application is a zero-build, client-side single-page checkout (`index.html`, `styles.css`, `app.js`) with no backend, database, or payment gateway, verification focuses on deterministic client-side pricing math, form validation, state preservation, immutable confirmation snapshots, and single-session duplicate-submit protection.

### In Scope
- Fixed 2-product catalog (`Wireless Mouse` at `$25.00` / `2500` cents; `USB-C Hub` at `$40.00` / `4000` cents)
- Cart add/remove/quantity controls (increment, decrement, direct numeric input, quantity-zero removal, negative/non-integer rejection)
- `Customer Name` required-field validation (whitespace trimming and at least one alphabetic character) and empty-cart validation
- State preservation on validation errors
- Immutable `confirmedOrder` snapshot and client-side duplicate-submit lock
- Automated Chromium tests via Playwright (`tests/checkout.spec.js`) and mandatory manual exploratory checks

### Known Scope & Architecture Limitation: Client-Side vs. Server-Side Idempotency
- **Current behavior:** On the first valid click of `Place Order`, the app sets `isOrderPlaced = true` and immediately disables the `Place Order` button. This prevents duplicate confirmations and duplicate order reference IDs from rapid double-clicks or repeated submits **within the current browser page session**.
- **Limitation:** Because there is no backend server, persistence layer, or idempotency key store, this guard is **strictly a client-side session lock**. Reloading the page, opening a second browser tab, or submitting from another device resets client memory and allows a new order to be placed. True payment-grade idempotency across reloads, tabs, or devices requires server-side idempotency keys and backend order state validation.

---

## 2. Risk-Prioritized Test Matrix

| Risk ID | Risk Description | Impact & Priority | Mitigation in Code | Verification Method |
| --- | --- | --- | --- | --- |
| R-01 | Incorrect line total or order total calculation (e.g., floating-point drift) | **High** (Direct revenue & customer trust impact) | All prices stored and multiplied in integer cents (`2500`, `4000`); formatted to `$XX.XX` with integer math only at render time | Automated (`tests/checkout.spec.js` — TC-AUTO-01, TC-AUTO-05) |
| R-02 | Duplicate order confirmation or multiple reference IDs on rapid double-click | **High** (Double-order / customer confusion) | Synchronous `isOrderPlaced` & `isSubmitting` guard + immediate `disabled = true` on `Place Order` | Automated (TC-AUTO-06) & Manual Mandatory (TC-MAN-02) |
| R-03 | Checkout allowed with empty cart, blank/whitespace-only, or numeric-only `Customer Name` | **High** (Invalid / unfulfillable orders) | Explicit `cart.length === 0` and `isValidCustomerName(name)` (`trimmed.length > 0 && /\p{L}/u.test(trimmed)`) blocking submit with `role="alert"` | Automated (TC-AUTO-02, TC-AUTO-03, TC-AUTO-04) & Manual Mandatory (TC-MAN-01) |
| R-04 | Confirmed order receipt mutates if cart or customer input changes post-submit | **High** (Receipt integrity failure) | Deeply frozen `confirmedOrder` snapshot (`Object.freeze`); confirmation rendered once from snapshot only | Manual Exploratory (TC-MAN-04) |
| R-05 | Customer input or cart items wiped after a validation error | **Medium** (High checkout abandonment friction) | Validation branch returns early without modifying `cart` or `customerNameInput.value` | Automated (TC-AUTO-02, TC-AUTO-03) & Manual Mandatory (TC-MAN-01) |
| R-06 | Quantity-zero fails to remove item, or negative/non-integer quantity corrupts totals | **Medium** (Incorrect cart state / negative totals) | `nextQuantity === 0` removes item; negative or non-integer inputs rejected/restored | Manual Exploratory (TC-MAN-03) |
| R-07 | Poor keyboard accessibility or missing live-region feedback for screen readers | **Low** (Usability / compliance gap) | Semantic `<main>`, `<section>`, `<label for>`, `<button>`, `role="alert"`, `aria-live="polite"` | Manual Exploratory (TC-MAN-05) |

---

## 3. Test Cases

### 3.1 Automated Browser Tests (`tests/checkout.spec.js`, Chromium)

| ID | Risk | Title | Steps | Expected Result |
| --- | --- | --- | --- | --- |
| TC-AUTO-01 | R-01, R-02, R-04 | Successful Checkout | 1. Open `/`.<br>2. Click `Add Wireless Mouse` and `Add USB-C Hub`.<br>3. Enter `Ada Lovelace` in `Customer Name`.<br>4. Click `Place Order`. | Single `Order Confirmed` heading and region visible; reference ID matches `ORD-XXXXXX`; customer name `Ada Lovelace`, itemized line totals (`$25.00`, `$40.00`), and order total `$65.00` match snapshot; `Place Order` button becomes disabled. |
| TC-AUTO-02 | R-03, R-05 | Empty and Whitespace-Only Customer Name Blocks Checkout | 1. Open `/`.<br>2. Click `Add Wireless Mouse`.<br>3. Submit empty `Customer Name`, then fill `'   '` and submit again. | `Order Confirmed` remains hidden; visible `role="alert"` shows `Please enter a valid customer name.`; `Wireless Mouse` (`$25.00`), `Order Total: $25.00`, and `'   '` remain preserved. |
| TC-AUTO-03 | R-03, R-05 | Numeric-Only Customer Name Blocks Checkout | 1. Open `/`.<br>2. Click `Add Wireless Mouse`.<br>3. Fill `'0'` and submit, then fill `'12345'` and submit. | `Order Confirmed` remains hidden; visible `role="alert"` shows `Please enter a valid customer name.`; cart items, total, and entered value remain preserved. |
| TC-AUTO-04 | R-03 | Alphanumeric Customer Name Containing Letters Is Accepted | 1. Open `/`.<br>2. Click `Add Wireless Mouse`.<br>3. Fill `'Ravi123'` and click `Place Order`. | `Order Confirmed` becomes visible with `Customer Name: Ravi123` and `Confirmed Order Total: $25.00`. |
| TC-AUTO-05 | R-01 | Quantity Change Updates Exact Total | 1. Open `/`.<br>2. Click `Add Wireless Mouse` and `Add USB-C Hub`.<br>3. Click `Increase quantity for Wireless Mouse` twice (qty = 3). | Quantity input displays `3`; `Wireless Mouse` shows `Line total: $75.00`; `USB-C Hub` shows `Line total: $40.00`; `Order Total: $115.00` is displayed. |
| TC-AUTO-06 | R-02 | Rapid Double-Click Creates Single Confirmation & Reference | 1. Open `/`.<br>2. Click `Add Wireless Mouse` and enter `'Priya'`.<br>3. Double-click `Place Order`. | Exactly 1 `Order Confirmed` heading/region and 1 `ORD-XXXXXX` reference ID appear; `Place Order` button becomes disabled. |

### 3.2 Manual & Exploratory Tests

| ID | Risk | Title | Mandatory | Steps | Expected Result | Latest Manual Result |
| --- | --- | --- | --- | --- | --- | --- |
| TC-MAN-01 | R-03, R-05 | Empty Cart Checkout | **Yes** | 1. Open `/` with an empty cart.<br>2. Type `Grace Hopper` into `Customer Name`.<br>3. Click `Place Order`. | Alert states cart is empty; no confirmation section appears; `Customer Name` still contains `Grace Hopper`. | **PASS** — Manually executed; empty-cart checkout blocked as expected. |
| TC-MAN-02 | R-02 | Rapid Double-Click on Place Order | **Yes** | 1. Add a product to the cart.<br>2. Enter customer name: `Priya`.<br>3. Click `Place Order` twice rapidly. | Only one order confirmation should be generated, even when `Place Order` is clicked twice rapidly. | **PASS** — Only one order confirmation appeared and only one order reference was generated. |
| TC-MAN-03 | R-06 | Quantity-Zero Removal & Negative/Non-Integer Input | No | 1. Add `Wireless Mouse` (qty 1), click `-` (or enter `0`).<br>2. Re-add `Wireless Mouse`, attempt to enter `-2` or `1.5` in quantity input. | Setting quantity to `0` removes `Wireless Mouse` and resets `Order Total: $0.00`. Negative or non-integer values are rejected/restored to the prior valid positive integer; line/order totals never go negative. | **NOT RUN — Requires Manual Human Execution** |
| TC-MAN-04 | R-04 | Post-Submit Snapshot Immutability | No | 1. Complete a valid order and note the confirmed items, customer name, and total.<br>2. Change `Customer Name`, add/remove cart items, or change quantities after confirmation appears. | `Order Confirmed` details (reference ID, customer name, items, line totals, and confirmed order total) remain completely unchanged. | **NOT RUN — Requires Manual Human Execution** |
| TC-MAN-05 | R-07 | Keyboard Navigation & Focus Stability | No | 1. Navigate controls using `Tab`, `Enter`/`Space`.<br>2. Type multi-digit quantity (`12`) in the quantity input. | All controls are keyboard reachable with visible focus rings; typing `12` does not drop focus after the first digit. | **NOT RUN — Requires Manual Human Execution** |
