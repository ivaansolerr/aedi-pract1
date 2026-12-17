import { expect, test } from '@playwright/test';

test('visits the app root url and navigates through mobile tabs', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/tabs\/home$/);
  await expect(page.getByRole('heading', { name: 'Debates de Ficción' })).toBeVisible();
  await expect(page.locator('[data-testid="backend-status-card"]')).toBeVisible();

  await page.getByRole('tab', { name: 'Obras' }).click();
  await expect(page).toHaveURL(/\/tabs\/works$/);
  await expect(page.getByRole('heading', { name: 'Explora películas, series y libros' })).toBeVisible();

  await page.getByRole('tab', { name: 'Cuenta' }).click();
  await expect(page).toHaveURL(/\/tabs\/account$/);
  await expect(page.getByRole('heading', { name: 'Acceso de miembros' })).toBeVisible();

  await page.getByRole('tab', { name: 'Inicio' }).click();
  await expect(page).toHaveURL(/\/tabs\/home$/);
});
