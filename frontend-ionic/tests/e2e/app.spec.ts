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
  await expect(page.getByRole('heading', { name: 'Accede con tu cuenta' })).toBeVisible();

  await page.getByRole('tab', { name: 'Inicio' }).click();
  await expect(page).toHaveURL(/\/tabs\/home$/);
});

test('handles mobile login, private route guard, logout and blocks back navigation', async ({ page }) => {
  await page.route('**/api/auth/login', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        token: 'jwt-e2e-token',
        user: { id: 'u1', username: 'ana', email: 'ana@test.com' },
      }),
    });
  });

  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        user: { id: 'u1', username: 'ana', email: 'ana@test.com' },
      }),
    });
  });

  // Visitante bloqueado al intentar acceder directamente a una ruta privada
  await page.goto('/tabs/account/session');
  await expect(page).toHaveURL(/\/login\?redirect=\/tabs\/account\/session$/);

  // Validación cliente de formulario vacío antes de llamar al backend
  await page.locator('[data-testid="login-submit-button"]').click();
  await expect(page.locator('[data-testid="email-error"]')).toBeVisible();
  await expect(page.locator('[data-testid="password-error"]')).toBeVisible();

  // Rellenar credenciales demo y acceder
  await page.locator('[data-testid="fill-demo-button"]').click();
  await page.locator('[data-testid="login-submit-button"]').click();

  // Redirigido automáticamente a la ruta privada solicitada
  await expect(page).toHaveURL(/\/tabs\/account\/session$/);
  await expect(page.locator('[data-testid="private-session-card"]')).toContainText('ana');

  // Cerrar sesión reemplaza historial y vuelve a Cuenta en modo visitante
  await page.locator('[data-testid="private-logout-button"]').click();
  await expect(page).toHaveURL(/\/tabs\/account$/);
  await expect(page.locator('[data-testid="account-visitor-card"]')).toBeVisible();

  // Intentar volver atrás no debe mostrar contenido privado
  await page.goBack();
  await expect(page).not.toHaveURL(/\/tabs\/account\/session$/);
});
