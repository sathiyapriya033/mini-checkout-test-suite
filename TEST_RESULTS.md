# Test Results — Mini Checkout & Browser Test Suite

## 1. Automated Test Execution (Playwright — Chromium)

- **Command Executed:** `npx playwright test`
- **Browser / Project:** Chromium (`Desktop Chrome`, Playwright Chromium v1255)
- **Web Server:** Managed automatically via `playwright.config.js` (`http://127.0.0.1:4173`)
- **Outcome:** **6 passed (3.8s)**

### Verbatim Terminal Output

```text
Running 6 tests using 4 workers

  ok 1 [chromium] › tests\checkout.spec.js:89:3 › Mini Checkout › Alphanumeric Customer Name containing letters is accepted (1.7s)
  ok 2 [chromium] › tests\checkout.spec.js:32:3 › Mini Checkout › Empty and whitespace-only Customer Name blocks checkout and preserves cart and input (1.9s)
  ok 4 [chromium] › tests\checkout.spec.js:8:3 › Mini Checkout › Successful Checkout displays single confirmation with reference ID and snapshot details (1.8s)
  ok 3 [chromium] › tests\checkout.spec.js:59:3 › Mini Checkout › Numeric-only Customer Name blocks checkout and preserves cart and input (1.9s)
  ok 6 [chromium] › tests\checkout.spec.js:119:3 › Mini Checkout › Rapid double-click on Place Order creates only one confirmation and one order reference (419ms)
  ok 5 [chromium] › tests\checkout.spec.js:101:3 › Mini Checkout › Quantity Change updates exact line totals and order total (576ms)

  6 passed (3.8s)
```

### Automated Test Summary

| Test ID | Test Case | Status | Duration |
| --- | --- | --- | --- |
| TC-AUTO-01 | Successful Checkout displays single confirmation with reference ID and snapshot details | **PASS** (Automated) | 1.8s |
| TC-AUTO-02 | Empty and whitespace-only Customer Name blocks checkout and preserves cart and input | **PASS** (Automated) | 1.9s |
| TC-AUTO-03 | Numeric-only Customer Name blocks checkout and preserves cart and input | **PASS** (Automated) | 1.9s |
| TC-AUTO-04 | Alphanumeric Customer Name containing letters is accepted | **PASS** (Automated) | 1.7s |
| TC-AUTO-05 | Quantity Change updates exact line totals and order total | **PASS** (Automated) | 576ms |
| TC-AUTO-06 | Rapid double-click on Place Order creates only one confirmation and one order reference | **PASS** (Automated) | 419ms |

### Defects Found & Fixed
1. **Strict-Mode Locator Collision (Initial Automated Run):** On the first run of `npx playwright test`, the quantity test failed because `getByLabel('Wireless Mouse quantity')` matched both the input label and the `-`/`+` button `aria-label` substrings. Updated button `aria-label`s to `"Decrease quantity for <Product>"` / `"Increase quantity for <Product>"` in `app.js` and used `{ exact: true }` in `tests/checkout.spec.js`.
2. **Numeric-Only Customer Name Accepted (Reported from Manual Testing):**
   - **Observed Issue:** Customer names without alphabetic characters (such as `0` or `12345`) passed validation because only `trimmedName.length === 0` was checked.
   - **Fix Applied:** Added `isValidCustomerName(name)` in `app.js` requiring `trimmed.length > 0 && /\p{L}/u.test(trimmed)` and updated the validation alert to `"Please enter a valid customer name."` while preserving cart and input state.
   - **Re-verification:** Added automated tests for numeric-only rejection (`0`, `12345`), empty/whitespace rejection, and alphanumeric acceptance (`Ravi123`); reran `npx playwright test` with all 5 tests passing (`5 passed (4.7s)`).

---

## 2. Manual Test Execution Records

> **Status Note:** Manual tests are tracked separately from the automated Playwright suite. Both mandatory manual tests (`TC-MAN-01` and `TC-MAN-02`) have been manually executed in the browser and passed; the additional exploratory checks (`TC-MAN-03` through `TC-MAN-05`) have **not yet been executed** and remain marked `NOT RUN — Requires Manual Human Execution`.

### Mandatory Manual Tests

| Test ID | Title | Priority | Steps to Execute | Expected Result | Observed Result | Status |
| --- | --- | --- | --- | --- | --- | --- |
| TC-MAN-01 | **Empty Cart Checkout** | High | 1. Start the app (`npx serve -l 4173 .` or `python -m http.server 4173`) and open `http://127.0.0.1:4173`.<br>2. Confirm cart shows `Your cart is empty.`<br>3. Enter `Grace Hopper` in `Customer Name`.<br>4. Click `Place Order`. | 1. Visible alert appears: `Your cart is empty. Please add at least one item before placing an order.`<br>2. No `Order Confirmed` section appears.<br>3. `Customer Name` still contains `Grace Hopper`. | Manually executed in the browser; empty-cart checkout was blocked with the validation alert, no confirmation appeared, and entered `Customer Name` remained preserved. | **PASS** (Manual) |
| TC-MAN-02 | **Rapid Double-Click on Place Order** | High | 1. Add a product to the cart.<br>2. Enter customer name: `Priya`.<br>3. Click `Place Order` twice rapidly. | Only one order confirmation should be generated, even when `Place Order` is clicked twice rapidly. | Added a product to the cart, entered customer name `Priya`, and clicked `Place Order` twice rapidly. Only one order confirmation appeared and only one order reference was generated. | **PASS** (Manual) |

### Additional Risk-Based Manual Exploratory Checks

| Test ID | Title | Priority | Steps to Execute | Expected Result | Observed Result | Status |
| --- | --- | --- | --- | --- | --- | --- |
| TC-MAN-03 | **Quantity-Zero Removal & Negative/Non-Integer Input** | Medium | 1. Add `Wireless Mouse` (qty 1) and click `-` (or type `0`).<br>2. Re-add `Wireless Mouse` and try entering `-2` or `1.5` into the quantity input. | Setting quantity to `0` removes the item and resets `Order Total: $0.00`. Negative/non-integer inputs are rejected/restored to the previous valid positive integer. | _Pending manual execution_ | **NOT RUN — Requires Manual Human Execution** |
| TC-MAN-04 | **Post-Submit Snapshot Immutability** | High | 1. Place a valid order and note the confirmed customer name, items, and total.<br>2. Edit `Customer Name`, add/remove items, or change cart quantities afterward. | The `Order Confirmed` summary remains completely unchanged and reflects only the frozen `confirmedOrder` snapshot. | _Pending manual execution_ | **NOT RUN — Requires Manual Human Execution** |
| TC-MAN-05 | **Keyboard Navigation & Multi-Digit Typing** | Low | 1. Navigate the page using `Tab` and `Enter`/`Space`.<br>2. Type `12` into a cart item's quantity input. | All interactive controls are reachable via keyboard; typing `12` updates totals to `12 × unit price` without losing focus after the first digit. | _Pending manual execution_ | **NOT RUN — Requires Manual Human Execution** |
