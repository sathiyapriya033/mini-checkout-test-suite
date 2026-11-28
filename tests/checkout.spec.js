const { test, expect } = require('@playwright/test');

test.describe('Mini Checkout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('Successful Checkout displays single confirmation with reference ID and snapshot details', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Add Wireless Mouse' }).click();
    await page.getByRole('button', { name: 'Add USB-C Hub' }).click();

    await page.getByLabel('Customer Name').fill('Ada Lovelace');
    await page.getByRole('button', { name: 'Place Order' }).click();

    const confirmationHeading = page.getByRole('heading', { name: 'Order Confirmed' });
    await expect(confirmationHeading).toHaveCount(1);
    await expect(confirmationHeading).toBeVisible();

    const confirmationRegion = page.getByRole('region', { name: 'Order Confirmed' });
    await expect(confirmationRegion).toBeVisible();
    await expect(confirmationRegion).toContainText(/Order Reference: ORD-\d{6}/);
    await expect(confirmationRegion).toContainText('Customer Name: Ada Lovelace');
    await expect(confirmationRegion).toContainText('Wireless Mouse — Qty: 1 × $25.00 = $25.00');
    await expect(confirmationRegion).toContainText('USB-C Hub — Qty: 1 × $40.00 = $40.00');
    await expect(confirmationRegion).toContainText('Confirmed Order Total: $65.00');

    await expect(page.getByRole('button', { name: 'Place Order' })).toBeDisabled();
  });

  test('Empty and whitespace-only Customer Name blocks checkout and preserves cart and input', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Add Wireless Mouse' }).click();

    const customerNameInput = page.getByLabel('Customer Name');
    const placeOrderButton = page.getByRole('button', { name: 'Place Order' });
    const alert = page.getByRole('alert');
    const cartList = page.getByRole('list', { name: 'Cart items' });

    await placeOrderButton.click();
    await expect(page.getByRole('heading', { name: 'Order Confirmed' })).toBeHidden();
    await expect(alert).toBeVisible();
    await expect(alert).toHaveText('Please enter a valid customer name.');

    await customerNameInput.fill('   ');
    await placeOrderButton.click();

    await expect(page.getByRole('heading', { name: 'Order Confirmed' })).toBeHidden();
    await expect(alert).toBeVisible();
    await expect(alert).toHaveText('Please enter a valid customer name.');
    await expect(cartList).toContainText('Wireless Mouse');
    await expect(cartList).toContainText('Line total: $25.00');
    await expect(page.getByText('Order Total: $25.00')).toBeVisible();
    await expect(customerNameInput).toHaveValue('   ');
  });

  test('Numeric-only Customer Name blocks checkout and preserves cart and input', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Add Wireless Mouse' }).click();

    const customerNameInput = page.getByLabel('Customer Name');
    const placeOrderButton = page.getByRole('button', { name: 'Place Order' });
    const alert = page.getByRole('alert');
    const cartList = page.getByRole('list', { name: 'Cart items' });

    await customerNameInput.fill('0');
    await placeOrderButton.click();

    await expect(page.getByRole('heading', { name: 'Order Confirmed' })).toBeHidden();
    await expect(alert).toBeVisible();
    await expect(alert).toHaveText('Please enter a valid customer name.');
    await expect(customerNameInput).toHaveValue('0');

    await customerNameInput.fill('12345');
    await placeOrderButton.click();

    await expect(page.getByRole('heading', { name: 'Order Confirmed' })).toBeHidden();
    await expect(alert).toBeVisible();
    await expect(alert).toHaveText('Please enter a valid customer name.');
    await expect(cartList).toContainText('Wireless Mouse');
    await expect(cartList).toContainText('Line total: $25.00');
    await expect(page.getByText('Order Total: $25.00')).toBeVisible();
    await expect(customerNameInput).toHaveValue('12345');
  });

  test('Alphanumeric Customer Name containing letters is accepted', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Wireless Mouse' }).click();

    await page.getByLabel('Customer Name').fill('Ravi123');
    await page.getByRole('button', { name: 'Place Order' }).click();

    const confirmationRegion = page.getByRole('region', { name: 'Order Confirmed' });
    await expect(confirmationRegion).toBeVisible();
    await expect(confirmationRegion).toContainText('Customer Name: Ravi123');
    await expect(confirmationRegion).toContainText('Confirmed Order Total: $25.00');
  });

  test('Quantity Change updates exact line totals and order total', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Wireless Mouse' }).click();
    await page.getByRole('button', { name: 'Add USB-C Hub' }).click();

    const increaseMouseBtn = page.getByRole('button', { name: 'Increase quantity for Wireless Mouse' });
    await increaseMouseBtn.click();
    await increaseMouseBtn.click();

    const cartList = page.getByRole('list', { name: 'Cart items' });
    const mouseRow = cartList.getByRole('listitem').filter({ hasText: 'Wireless Mouse' });
    const hubRow = cartList.getByRole('listitem').filter({ hasText: 'USB-C Hub' });

    await expect(page.getByLabel('Wireless Mouse quantity', { exact: true })).toHaveValue('3');
    await expect(mouseRow).toContainText('Line total: $75.00');
    await expect(hubRow).toContainText('Line total: $40.00');
    await expect(page.getByText('Order Total: $115.00')).toBeVisible();
  });

  test('Rapid double-click on Place Order creates only one confirmation and one order reference', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Add Wireless Mouse' }).click();
    await page.getByLabel('Customer Name').fill('Priya');

    const placeOrderButton = page.getByRole('button', { name: 'Place Order' });
    await placeOrderButton.dblclick();

    const confirmationHeading = page.getByRole('heading', { name: 'Order Confirmed' });
    await expect(confirmationHeading).toHaveCount(1);
    await expect(confirmationHeading).toBeVisible();

    const confirmationRegion = page.getByRole('region', { name: 'Order Confirmed' });
    await expect(confirmationRegion).toHaveCount(1);
    await expect(confirmationRegion.getByText(/Order Reference: ORD-\d{6}/)).toHaveCount(1);
    await expect(confirmationRegion).toContainText('Customer Name: Priya');
    await expect(placeOrderButton).toBeDisabled();
  });
});
