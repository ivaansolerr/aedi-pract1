import { expect, test } from '@playwright/test';

test('visits the app root url and navigates through mobile tabs', async ({ page }) => {
  await page.route(/\/api\/works(?:\?|$)/, (route) =>
    route.fulfill({
      json: {
        works: [],
        pagination: { total: 0, page: 1, limit: 6, totalPages: 0 },
      },
    }),
  );
  await page.goto('/');

  await expect(page).toHaveURL(/\/tabs\/home$/);
  await expect(page.getByRole('heading', { name: 'Debates de Ficción' })).toBeVisible();
  await expect(page.locator('[data-testid="backend-status-card"]')).toBeVisible();

  await page.getByRole('tab', { name: 'Obras' }).click();
  await expect(page).toHaveURL(/\/tabs\/works$/);
  await expect(page.getByRole('heading', { name: 'Catálogo de obras' })).toBeVisible();
  await expect(page.getByText('Todavía no hay obras en el catálogo.')).toBeVisible();

  await page.getByRole('tab', { name: 'Cuenta' }).click();
  await expect(page).toHaveURL(/\/tabs\/account$/);
  await expect(page.getByRole('heading', { name: 'Accede con tu cuenta' })).toBeVisible();

  await page.getByRole('tab', { name: 'Inicio' }).click();
  await expect(page).toHaveURL(/\/tabs\/home$/);
});

test('loads more works on mobile and resets combined server filters', async ({ page }) => {
  const works = Array.from({ length: 7 }, (_, index) => ({
    id: String(index + 1),
    title: index === 6 ? 'Dune' : `Obra ${index + 1}`,
    type: 'book',
    genre: 'Ciencia ficción',
    release_year: index === 6 ? 1965 : 2000,
    synopsis: 'Sinopsis de la obra de ficción.',
  }));
  await page.route(/\/api\/works(?:\?|$)/, (route) => {
    const params = new URL(route.request().url()).searchParams;
    const currentPage = Number(params.get('page'));
    const limit = Number(params.get('limit'));
    const filtered = works.filter(
      (work) =>
        work.title.toLowerCase().includes(params.get('title')?.toLowerCase() ?? '') &&
        (!params.has('type') || params.get('type') === work.type) &&
        (!params.has('genre') || params.get('genre') === work.genre) &&
        (!params.has('release_year') || params.get('release_year') === String(work.release_year)),
    );
    return route.fulfill({
      json: {
        works: filtered.slice((currentPage - 1) * limit, currentPage * limit),
        pagination: {
          total: filtered.length,
          page: currentPage,
          limit,
          totalPages: Math.ceil(filtered.length / limit),
        },
      },
    });
  });

  await page.goto('/tabs/works');
  await expect(page.getByText('Obra 6', { exact: true })).toBeVisible();
  await expect(page.locator('ion-card')).toHaveCount(6);
  const scroll = page.locator('ion-content .inner-scroll');
  await scroll.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(page.getByText('Dune', { exact: true })).toBeVisible();
  await expect(page.locator('ion-card')).toHaveCount(7);

  await page.getByPlaceholder('Buscar por título').fill('Dune');
  await expect(page.locator('ion-card')).toHaveCount(1);
  await page.locator('ion-select').click();
  await page.getByRole('radio', { name: 'Libro' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await page.getByRole('textbox', { name: 'Género' }).fill('Ciencia ficción');
  await page.getByRole('spinbutton', { name: 'Año de lanzamiento' }).fill('1965');

  const filtered = page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname === '/api/works' && url.searchParams.get('type') === 'book';
  });
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  const { searchParams } = new URL((await filtered).url());
  expect(Object.fromEntries(searchParams)).toEqual({
    title: 'Dune',
    type: 'book',
    genre: 'Ciencia ficción',
    release_year: '1965',
    page: '1',
    limit: '6',
  });
  await expect(page.getByText('Libro · Ciencia ficción · 1965')).toBeVisible();

  await page.getByRole('button', { name: 'Restablecer filtros' }).click();
  await expect(page.getByText('Obra 1', { exact: true })).toBeVisible();
  await expect(page.locator('ion-card')).toHaveCount(6);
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
