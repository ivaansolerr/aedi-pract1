import { expect, test } from '@playwright/test';

const work = {
  id: 'obra-1',
  title: 'Dune',
  type: 'book',
  genre: 'Ciencia ficción',
  release_year: 1965,
  duration: '400 páginas',
  synopsis: 'Sinopsis de la obra',
};
const debates = Array.from({ length: 7 }, (_, index) => ({
  id: String(index + 1),
  work_id: work.id,
  user_id: 'ana',
  title: `Debate ${index + 1}`,
  description: 'Una descripción del debate.',
  author_name: 'Ana',
  work_title: work.title,
  created_at: '2026-12-17T09:00:00Z',
}));

test('comparte una obra y copia un debate desde las fichas públicas', async ({ page }) => {
  await page.route('**/api/works/obra-1', (route) => route.fulfill({ json: { work } }));
  await page.route('**/api/debates/1', (route) => route.fulfill({ json: { debate: debates[0] } }));
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      canShare: { value: () => location.pathname.includes('/works/') },
      share: { value: async (content: ShareData) => sessionStorage.setItem('shared', content.text ?? '') },
      clipboard: { value: { writeText: async (text: string) => sessionStorage.setItem('copied', text) } },
    });
  });

  await page.goto('/tabs/works/obra-1');
  await page.getByRole('button', { name: 'Compartir', exact: true }).click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('shared'))).toBe('Dune\nCiencia ficción\n1965');
  await expect(page.getByRole('button', { name: 'Acciones de la obra' })).toHaveCount(0);

  await page.goto('/tabs/debates/1');
  await page.getByRole('button', { name: 'Compartir', exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('copied')))
    .toContain('Debate 1\nUna descripción del debate.\nObra: Dune');
  await expect(page.locator('ion-toast')).toContainText('Contenido copiado al portapapeles.');
  await expect(page.getByRole('button', { name: 'Eliminar debate' })).toHaveCount(0);
});

test('navega desde la ficha al listado filtrado, pagina y conserva el contexto entre pestañas', async ({ page }) => {
  await page.route(/\/api\/works(?:\?|$)/, (route) =>
    route.fulfill({ json: { works: [work], pagination: { total: 1, totalPages: 1, limit: 6, page: 1 } } }),
  );
  await page.route('**/api/works/obra-1', (route) => route.fulfill({ json: { work } }));
  await page.route(/\/api\/debates(?:\?|$)/, (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get('work_id')).toBe(work.id);
    const number = Number(params.get('page'));
    return route.fulfill({
      json: {
        debates: debates.slice((number - 1) * 6, number * 6),
        pagination: { total: 7, totalPages: 2, limit: 6, page: number },
      },
    });
  });
  await page.route('**/api/debates/7', (route) => route.fulfill({ json: { debate: debates[6] } }));
  await page.goto('/tabs/works');
  await page.getByText('Dune', { exact: true }).click();
  await page.getByRole('link', { name: 'Ver debates' }).click();
  await expect(page).toHaveURL('/tabs/debates?work_id=obra-1');
  const list = page.getByTestId('debates-list');
  await expect(list.locator('ion-card')).toHaveCount(6);
  await page
    .locator('.ion-page:has(> ion-content [data-testid="debates-list"]) ion-content .inner-scroll')
    .evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
  await expect(list.locator('ion-card')).toHaveCount(7);
  await list.getByText('Debate 7', { exact: true }).click();
  await expect(page).toHaveURL('/tabs/debates/7?work_id=obra-1');
  await expect(page.locator('.detail').getByText('Por Ana · Dune')).toBeVisible();
  const debateHeading = page.getByRole('heading', { name: 'Debate 7', exact: true });

  await page.getByRole('tab', { name: 'Obras' }).click();
  await expect(page).toHaveURL('/tabs/works/obra-1');
  await expect(page.getByRole('heading', { name: 'Dune', exact: true })).toBeVisible();
  await expect(debateHeading).toBeHidden();
  await page.getByRole('tab', { name: 'Debates' }).click();
  await expect(page).toHaveURL('/tabs/debates/7?work_id=obra-1');
  await expect(debateHeading).toBeVisible();
  await page.locator('ion-toolbar').filter({ hasText: 'Detalle del debate' }).locator('ion-back-button').click();
  await expect(page).toHaveURL('/tabs/debates?work_id=obra-1');
  await expect(list.locator('ion-card')).toHaveCount(7);
  await expect(list.getByRole('link', { name: 'Crear debate' })).toHaveCount(0);
});

test('muestra errores reintentables y el estado vacío en modo oscuro', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  let calls = 0;
  await page.route(/\/api\/debates(?:\?|$)/, (route) => {
    if (++calls === 1) return route.abort('failed');
    return route.fulfill({ json: { debates: [], pagination: { total: 0, totalPages: 0, page: 1, limit: 6 } } });
  });
  await page.goto('/tabs/debates');
  await expect(page.getByRole('alert')).toContainText('No se pudieron cargar');
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Todavía no hay debates.');
});

test('un 401 al borrar conserva la ficha pública y desactiva el borrado', async ({ page }) => {
  const author = { id: 'ana', username: 'Ana' };
  await page.addInitScript((user) => {
    localStorage.setItem('auth_token', 'token-de-prueba');
    localStorage.setItem('auth_user', JSON.stringify(user));
  }, author);
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { user: author } }));
  await page.route('**/api/debates/1', (route) =>
    route.request().method() === 'DELETE'
      ? route.fulfill({ status: 401, json: { message: 'Token caducado' } })
      : route.fulfill({ json: { debate: debates[0] } }),
  );
  await page.goto('/tabs/debates/1');
  await expect(page.getByRole('button', { name: 'Compartir', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar debate' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Tu sesión ha caducado');
  await expect(page.getByRole('button', { name: 'Eliminar debate' })).toHaveCount(0);
  await expect(page.locator('.detail').getByRole('heading', { name: 'Debate 1', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('auth_token'))).toBeNull();
});
