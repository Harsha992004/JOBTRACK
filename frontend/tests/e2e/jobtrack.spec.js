import { test, expect } from '@playwright/test';

// E2E tests run against the real backend + MongoDB Atlas.
// The suite creates ONE test application and deletes it at the end.
// Requires backend on :5000 and frontend on :5173.

const TEST_COMPANY = 'E2E TestCorp';
const TEST_ROLE = 'E2E Test Role';

test.describe.serial('JobTrack E2E', () => {
  test('dashboard loads with stats', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();
    await expect(page.getByText('Total Applications')).toBeVisible();
  });

  test('add application via form', async ({ page }) => {
    await page.goto('/add');
    await page.getByPlaceholder('e.g. TechNova').fill(TEST_COMPANY);
    await page.getByPlaceholder('e.g. Frontend Developer').fill(TEST_ROLE);
    await page.getByPlaceholder(/Bengaluru/).fill('Remote');
    await page.locator('form').getByRole('button', { name: /add application/i }).click();
    await expect(page).toHaveURL(/\/applications/);
    await expect(page.getByText(TEST_COMPANY)).toBeVisible();
  });

  test('search finds the new application', async ({ page }) => {
    await page.goto('/applications');
    await page.getByPlaceholder(/search company/i).fill(TEST_COMPANY);
    await expect(page.getByText(TEST_COMPANY)).toBeVisible();
  });

  test('edit application updates status', async ({ page }) => {
    await page.goto('/applications');
    await page.getByPlaceholder(/search company/i).fill(TEST_COMPANY);
    const row = page.getByRole('row').filter({ hasText: TEST_COMPANY });
    await row.getByRole('button', { name: /^edit$/i }).click();
    await expect(page).toHaveURL(/\/edit\//);
    await page.locator('select').nth(1).selectOption('Interview'); // Status select
    await page.locator('form').getByRole('button', { name: /update application/i }).click();
    await expect(page).toHaveURL(/\/applications/);
  });

  test('status history recorded in detail view', async ({ page }) => {
    await page.goto('/applications');
    await page.getByPlaceholder(/search company/i).fill(TEST_COMPANY);
    const row = page.getByRole('row').filter({ hasText: TEST_COMPANY });
    await row.getByTitle('View details').click();
    await expect(page.getByText('Status Timeline')).toBeVisible();
    const timeline = page
      .getByRole('heading', { name: 'Status Timeline' })
      .locator('xpath=..')
      .locator('ol');
    await expect(timeline.getByText('Interview', { exact: true })).toBeVisible();
  });

  test('calendar page renders', async ({ page }) => {
    await page.goto('/calendar');
    await expect(page.getByRole('heading', { name: /calendar/i })).toBeVisible();
  });

  test('dark mode toggle persists', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Toggle dark mode').first().click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    // restore light mode
    await page.getByLabel('Toggle dark mode').first().click();
  });

  test('delete test application', async ({ page }) => {
    await page.goto('/applications');
    await page.getByPlaceholder(/search company/i).fill(TEST_COMPANY);
    const row = page.getByRole('row').filter({ hasText: TEST_COMPANY });
    await row.getByRole('button', { name: /^delete$/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: /^delete$/i }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('cell', { name: TEST_COMPANY })).toHaveCount(0);
  });
});
