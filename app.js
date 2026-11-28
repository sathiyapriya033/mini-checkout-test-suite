"use strict";

/**
 * Fixed product catalog with prices stored strictly in integer cents.
 */
const PRODUCTS = Object.freeze([
  Object.freeze({
    id: "wireless-mouse",
    name: "Wireless Mouse",
    priceCents: 2500,
  }),
  Object.freeze({
    id: "usb-c-hub",
    name: "USB-C Hub",
    priceCents: 4000,
  }),
]);

const PRODUCTS_BY_ID = new Map(PRODUCTS.map((product) => [product.id, product]));

let cart = [];
let isSubmitting = false;
let isOrderPlaced = false;
let confirmedOrder = null;

const productListEl = document.getElementById("product-list");
const cartContainerEl = document.getElementById("cart-container");
const orderTotalEl = document.getElementById("order-total");
const checkoutFormEl = document.getElementById("checkout-form");
const customerNameInputEl = document.getElementById("customer-name");
const checkoutErrorEl = document.getElementById("checkout-error");
const placeOrderBtnEl = document.getElementById("place-order-btn");
const orderConfirmationEl = document.getElementById("order-confirmation");
const confirmationDetailsEl = document.getElementById("confirmation-details");

/**
 * Formats integer cents as a dollar string (e.g. 2500 -> "$25.00") without floating-point math.
 */
function formatCents(cents) {
  const safeCents = Math.max(0, Math.trunc(cents));
  const dollars = Math.floor(safeCents / 100);
  const remainder = String(safeCents % 100).padStart(2, "0");
  return `$${dollars}.${remainder}`;
}

function generateOrderId() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `ORD-${randomDigits}`;
}

function showError(message) {
  checkoutErrorEl.textContent = message;
  checkoutErrorEl.hidden = false;
}

function clearError() {
  checkoutErrorEl.textContent = "";
  checkoutErrorEl.hidden = true;
}

function computeOrderTotalCents() {
  return cart.reduce((sum, item) => {
    const product = PRODUCTS_BY_ID.get(item.productId);
    return sum + product.priceCents * item.quantity;
  }, 0);
}

function addToCart(productId) {
  if (!PRODUCTS_BY_ID.has(productId)) {
    return;
  }

  const wasEmpty = cart.length === 0;
  const existingItem = cart.find((item) => item.productId === productId);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ productId, quantity: 1 });
  }

  if (wasEmpty) {
    clearError();
  }
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter((item) => item.productId !== productId);
  renderCart();
}

function setCartQuantity(productId, nextQuantity, { skipReRender = false } = {}) {
  if (!Number.isInteger(nextQuantity) || nextQuantity < 0) {
    return;
  }

  if (nextQuantity === 0) {
    removeFromCart(productId);
    return;
  }

  const item = cart.find((entry) => entry.productId === productId);
  if (item) {
    item.quantity = nextQuantity;
    if (!skipReRender) {
      renderCart();
    }
  }
}

function renderCatalog() {
  productListEl.replaceChildren();

  for (const product of PRODUCTS) {
    const listItem = document.createElement("li");
    listItem.className = "product-item";

    const info = document.createElement("div");
    info.className = "item-info";

    const nameEl = document.createElement("strong");
    nameEl.textContent = product.name;

    const priceEl = document.createElement("span");
    priceEl.className = "item-price";
    priceEl.textContent = formatCents(product.priceCents);

    info.append(nameEl, priceEl);

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.textContent = `Add ${product.name}`;
    addButton.addEventListener("click", () => addToCart(product.id));

    listItem.append(info, addButton);
    productListEl.append(listItem);
  }
}

function renderCart() {
  cartContainerEl.replaceChildren();

  if (cart.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "empty-message";
    emptyMessage.textContent = "Your cart is empty.";
    cartContainerEl.append(emptyMessage);
    orderTotalEl.textContent = formatCents(0);
    return;
  }

  const cartList = document.createElement("ul");
  cartList.className = "cart-list";
  cartList.setAttribute("aria-label", "Cart items");

  let orderTotalCents = 0;

  for (const item of cart) {
    const product = PRODUCTS_BY_ID.get(item.productId);
    const lineTotalCents = product.priceCents * item.quantity;
    orderTotalCents += lineTotalCents;

    const cartRow = document.createElement("li");
    cartRow.className = "cart-item";

    const itemInfo = document.createElement("div");
    itemInfo.className = "item-info";

    const itemName = document.createElement("strong");
    itemName.textContent = product.name;

    const unitPrice = document.createElement("span");
    unitPrice.className = "item-price";
    unitPrice.textContent = `Unit price: ${formatCents(product.priceCents)}`;

    const lineTotal = document.createElement("span");
    lineTotal.textContent = `Line total: ${formatCents(lineTotalCents)}`;

    itemInfo.append(itemName, unitPrice, lineTotal);

    const controls = document.createElement("div");
    controls.className = "cart-controls";

    const decrementBtn = document.createElement("button");
    decrementBtn.type = "button";
    decrementBtn.textContent = "-";
    decrementBtn.setAttribute("aria-label", `Decrease quantity for ${product.name}`);
    decrementBtn.addEventListener("click", () => {
      setCartQuantity(product.id, item.quantity - 1);
    });

    const inputId = `qty-${product.id}`;
    const qtyLabel = document.createElement("label");
    qtyLabel.className = "qty-label";
    qtyLabel.setAttribute("for", inputId);
    qtyLabel.textContent = `${product.name} quantity`;

    const qtyInput = document.createElement("input");
    qtyInput.id = inputId;
    qtyInput.className = "qty-input";
    qtyInput.type = "number";
    qtyInput.min = "0";
    qtyInput.step = "1";
    qtyInput.value = String(item.quantity);

    const applyTypedQuantity = (parsed) => {
      if (parsed === 0) {
        setCartQuantity(product.id, 0);
        return;
      }

      setCartQuantity(product.id, parsed, { skipReRender: true });
      lineTotal.textContent = `Line total: ${formatCents(product.priceCents * parsed)}`;
      orderTotalEl.textContent = formatCents(computeOrderTotalCents());
    };

    qtyInput.addEventListener("input", () => {
      const raw = qtyInput.value.trim();
      if (raw === "") {
        return;
      }

      const parsed = Number(raw);
      if (!Number.isInteger(parsed) || parsed < 0) {
        qtyInput.value = String(item.quantity);
        return;
      }

      applyTypedQuantity(parsed);
    });

    qtyInput.addEventListener("change", () => {
      const raw = qtyInput.value.trim();
      const parsed = Number(raw);
      if (raw === "" || !Number.isInteger(parsed) || parsed < 0) {
        qtyInput.value = String(item.quantity);
        return;
      }

      if (parsed !== item.quantity) {
        applyTypedQuantity(parsed);
      }
    });

    const incrementBtn = document.createElement("button");
    incrementBtn.type = "button";
    incrementBtn.textContent = "+";
    incrementBtn.setAttribute("aria-label", `Increase quantity for ${product.name}`);
    incrementBtn.addEventListener("click", () => {
      setCartQuantity(product.id, item.quantity + 1);
    });

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.textContent = "Remove";
    removeBtn.setAttribute("aria-label", `Remove ${product.name}`);
    removeBtn.addEventListener("click", () => {
      removeFromCart(product.id);
    });

    controls.append(decrementBtn, qtyLabel, qtyInput, incrementBtn, removeBtn);
    cartRow.append(itemInfo, controls);
    cartList.append(cartRow);
  }

  cartContainerEl.append(cartList);
  orderTotalEl.textContent = formatCents(orderTotalCents);
}

/**
 * Renders confirmation strictly from the immutable confirmedOrder snapshot.
 */
function renderConfirmation(snapshot) {
  confirmationDetailsEl.replaceChildren();

  const summary = document.createElement("div");
  summary.className = "confirmation-summary";

  const orderIdEl = document.createElement("p");
  orderIdEl.textContent = `Order Reference: ${snapshot.orderId}`;

  const customerEl = document.createElement("p");
  customerEl.textContent = `Customer Name: ${snapshot.customerName}`;

  const itemsHeading = document.createElement("p");
  itemsHeading.textContent = "Confirmed Items:";

  const itemsList = document.createElement("ul");
  itemsList.className = "confirmation-items";

  for (const item of snapshot.items) {
    const li = document.createElement("li");
    li.textContent = `${item.name} — Qty: ${item.quantity} × ${formatCents(item.unitPriceCents)} = ${formatCents(item.lineTotalCents)}`;
    itemsList.append(li);
  }

  const totalEl = document.createElement("p");
  const totalStrong = document.createElement("strong");
  totalStrong.textContent = `Confirmed Order Total: ${formatCents(snapshot.orderTotalCents)}`;
  totalEl.append(totalStrong);

  summary.append(orderIdEl, customerEl, itemsHeading, itemsList, totalEl);
  confirmationDetailsEl.append(summary);
  orderConfirmationEl.hidden = false;
}

function isValidCustomerName(name) {
  const trimmed = name.trim();
  return trimmed.length > 0 && /\p{L}/u.test(trimmed);
}

customerNameInputEl.addEventListener("input", () => {
  if (!checkoutErrorEl.hidden && isValidCustomerName(customerNameInputEl.value) && cart.length > 0) {
    clearError();
  }
});

checkoutFormEl.addEventListener("submit", (event) => {
  event.preventDefault();

  if (isOrderPlaced || isSubmitting) {
    return;
  }

  const trimmedName = customerNameInputEl.value.trim();

  if (cart.length === 0) {
    showError("Your cart is empty. Please add at least one item before placing an order.");
    return;
  }

  if (!isValidCustomerName(trimmedName)) {
    showError("Please enter a valid customer name.");
    return;
  }

  // Lock client-side submission state immediately to block rapid double-clicks.
  isSubmitting = true;
  isOrderPlaced = true;
  placeOrderBtnEl.disabled = true;
  clearError();

  const frozenItems = Object.freeze(
    cart.map((cartItem) => {
      const product = PRODUCTS_BY_ID.get(cartItem.productId);
      const lineTotalCents = product.priceCents * cartItem.quantity;
      return Object.freeze({
        productId: product.id,
        name: product.name,
        unitPriceCents: product.priceCents,
        quantity: cartItem.quantity,
        lineTotalCents,
      });
    })
  );

  const orderTotalCents = frozenItems.reduce((sum, item) => sum + item.lineTotalCents, 0);

  confirmedOrder = Object.freeze({
    orderId: generateOrderId(),
    customerName: trimmedName,
    items: frozenItems,
    orderTotalCents,
  });

  isSubmitting = false;
  renderConfirmation(confirmedOrder);
});

renderCatalog();
renderCart();
