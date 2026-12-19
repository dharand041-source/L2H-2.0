import { expect, test } from '@playwright/test';

test.describe('Public pages & authentication guards', () => {
  test('homepage renders and public careers page is accessible', async ({ page }) => {
    await page.goto('/en');
    await expect(page).toHaveURL(/\/en/);
    await expect(page.locator('body')).toBeVisible();

    await page.goto('/en/careers');
    await expect(page).toHaveURL(/\/en\/careers/);
    await expect(page.getByText(/Full-Stack/i).first()).toBeVisible();
  });

  test('unauthenticated access to protected routes redirects to login', async ({ page }) => {
    await page.goto('/en/app/dashboard');
    await expect(page).toHaveURL(/\/en\/auth\/login/);

    await page.goto('/en/app/events');
    await expect(page).toHaveURL(/\/en\/auth\/login/);
  });

  test('invalid credentials show error message on login without crashing', async ({ page }) => {
    await page.goto('/en/auth/login');
    await page.locator('input[type="email"]').fill('wrong@learn2hire.test');
    await page.locator('input[type="password"]').fill('WrongPassword!');
    await page.locator('button[type="submit"]').click();

    await expect(page.getByText(/Invalid login credentials/i)).toBeVisible();
  });
});
