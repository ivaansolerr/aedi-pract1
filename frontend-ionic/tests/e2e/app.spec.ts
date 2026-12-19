import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

test('opens login at the root and allows public navigation through mobile tabs', async ({ page }) => {
  await page.route(/\/api\/works(?:\?|$)/, (route) =>
    route.fulfill({
      json: {
        works: [],
        pagination: { total: 0, page: 1, limit: 6, totalPages: 0 },
      },
    }),
  );
  await page.goto('/');
  await expect(page).toHaveURL('/login');
  await expect(page.getByTestId('login-submit-button')).toBeVisible();

  await page.goto('/tabs/home');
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
  await page.waitForSelector('[data-testid="works-catalogue"] ion-card', { state: 'attached', timeout: 5000 });
  await expect(page.getByText('Obra 6', { exact: true })).toBeVisible();
  await expect(page.locator('[data-testid="works-catalogue"] ion-card')).toHaveCount(6);
  const scroll = page.locator('ion-content .inner-scroll');
  await scroll.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(page.getByText('Dune', { exact: true })).toBeVisible();
  await expect(page.locator('[data-testid="works-catalogue"] ion-card')).toHaveCount(7);

  await page.getByPlaceholder('Buscar por título').fill('Dune');
  await expect(page.locator('[data-testid="works-catalogue"] ion-card')).toHaveCount(1);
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
  await expect(page.locator('[data-testid="works-catalogue"] ion-card')).toHaveCount(6);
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

test('catalogo -> detalle -> recarga URL -> volver conserva estado', async ({ page }) => {
  const works = [
    {
      id: '1',
      title: 'Dune',
      type: 'book',
      genre: 'Ciencia ficción',
      release_year: 1965,
      synopsis: 'Sinopsis de Dune.',
    },
    {
      id: '2',
      title: 'Fundación',
      type: 'book',
      genre: 'Ciencia ficción',
      release_year: 1951,
      synopsis: 'Sinopsis de Fundación.',
    },
  ];
  await page.route(/\/api\/works(?:\?|$)/, (route) =>
    route.fulfill({
      json: { works, pagination: { total: works.length, page: 1, limit: 6, totalPages: 1 } },
    }),
  );
  await page.route('**/api/works/1', (route) =>
    route.fulfill({
      json: { work: { ...works[0], duration: '412 páginas', created_at: '2024-01-15T10:00:00Z' } },
    }),
  );

  await page.goto('/tabs/works');
  await expect(page.getByRole('heading', { name: 'Catálogo de obras' })).toBeVisible();
  await page.waitForSelector('[data-testid="works-catalogue"] ion-card', { state: 'attached', timeout: 5000 });
  await expect(page.locator('[data-testid="works-catalogue"] ion-card')).toHaveCount(2);

  // Click en la primera tarjeta para ir al detalle
  await page.locator('[data-testid="works-catalogue"] ion-card').first().click();
  await expect(page).toHaveURL(/\/tabs\/works\/1$/);
  // En la página de detalle, el título está en ion-title de la toolbar (filtrar por el que contiene Dune)
  await expect(page.locator('ion-title').filter({ hasText: 'Dune' })).toBeVisible();
  await expect(page.getByText('Sinopsis de Dune.', { exact: true }).last()).toBeVisible();
  await expect(page.getByText('412 páginas')).toBeVisible();

  // Recarga la URL directamente (simula F5 o acceso directo)
  await page.reload();
  await expect(page).toHaveURL(/\/tabs\/works\/1$/);
  await expect(page.locator('ion-title').filter({ hasText: 'Dune' })).toBeVisible();

  // Volver al catálogo usando el botón back de la toolbar
  await page.locator('ion-back-button').click();
  await expect(page).toHaveURL(/\/tabs\/works$/);
  // Estado conservado: la lista sigue intacta con 2 tarjetas
  await page.waitForSelector('[data-testid="works-catalogue"] ion-card', { state: 'attached', timeout: 5000 });
  await expect(page.locator('[data-testid="works-catalogue"] ion-card')).toHaveCount(2);
});

test('navegación móvil: pestaña Obras -> detalle -> volver (toolbar back) -> lista intacta', async ({ page }) => {
  const works = Array.from({ length: 5 }, (_, index) => ({
    id: String(index + 1),
    title: `Obra ${index + 1}`,
    type: 'book',
    genre: 'Fantasía',
    release_year: 2000 + index,
    synopsis: `Sinopsis de la obra ${index + 1}.`,
  }));
  await page.route(/\/api\/works(?:\?|$)/, (route) =>
    route.fulfill({
      json: { works, pagination: { total: works.length, page: 1, limit: 6, totalPages: 1 } },
    }),
  );
  await page.route('**/api/works/3', (route) =>
    route.fulfill({
      json: { work: { ...works[2], duration: '300 páginas', created_at: '2024-02-01T12:00:00Z' } },
    }),
  );

  await page.goto('/tabs/home');
  await expect(page).toHaveURL(/\/tabs\/home$/);

  // Navegar a la pestaña Obras
  await page.getByRole('tab', { name: 'Obras' }).click();
  await expect(page).toHaveURL(/\/tabs\/works$/);
  // Esperar a que carguen las tarjetas (scope al catálogo de obras)
  await page.waitForSelector('[data-testid="works-catalogue"] ion-card', { state: 'attached', timeout: 5000 });
  await expect(page.locator('[data-testid="works-catalogue"] ion-card')).toHaveCount(5);

  // Click en la tercera tarjeta
  await page.locator('[data-testid="works-catalogue"] ion-card').nth(2).click();
  await expect(page).toHaveURL(/\/tabs\/works\/3$/);
  await expect(page.locator('ion-title').filter({ hasText: 'Obra 3' })).toBeVisible();

  // Volver usando el botón back de la toolbar (navegación móvil)
  await page.locator('ion-back-button').click();
  await expect(page).toHaveURL(/\/tabs\/works$/);

  // La lista debe estar intacta con 5 tarjetas (estado conservado)
  await page.waitForSelector('[data-testid="works-catalogue"] ion-card', { state: 'attached', timeout: 5000 });
  await expect(page.locator('[data-testid="works-catalogue"] ion-card')).toHaveCount(5);
});

test('visitante no ve FAB ni menú de acciones en detalle', async ({ page }) => {
  const works = [
    {
      id: '1',
      title: 'Dune',
      type: 'book',
      genre: 'Ciencia ficción',
      release_year: 1965,
      synopsis: 'Sinopsis de Dune.',
    },
  ];
  await page.route(/\/api\/works(?:\?|$)/, (route) =>
    route.fulfill({
      json: { works, pagination: { total: works.length, page: 1, limit: 6, totalPages: 1 } },
    }),
  );
  await page.route('**/api/works/1', (route) =>
    route.fulfill({
      json: { work: { ...works[0], duration: '412 páginas', created_at: '2024-01-15T10:00:00Z' } },
    }),
  );

  await page.goto('/tabs/works');
  await page.waitForSelector('[data-testid="works-catalogue"] ion-card', { state: 'attached', timeout: 5000 });

  // Visitante no ve FAB (botón crear)
  await expect(page.locator('[data-testid="create-work-fab"]')).not.toBeVisible();

  // Ir al detalle
  await page.locator('[data-testid="works-catalogue"] ion-card').first().click();
  await expect(page).toHaveURL(/\/tabs\/works\/1$/);

  await expect(page.getByRole('button', { name: 'Acciones de la obra' })).toHaveCount(0);
  for (const path of ['/tabs/works/new', '/tabs/works/1/edit']) {
    await page.goto(path);
    await expect(page).toHaveURL('/login?redirect=' + path);
  }
});

const existingWork = {
  id: '1',
  title: 'Obra original',
  type: 'book',
  genre: 'Fantasía',
  release_year: 2000,
  duration: '300 páginas',
  synopsis: 'Sinopsis de la obra original.',
  created_at: '2024-01-15T10:00:00Z',
};

async function mockWorks(page: Page, deleteStatus: (attempt: number) => number | Promise<number> = () => 200) {
  const works = [{ ...existingWork }];
  const saved: (typeof existingWork)[] = [];
  const deletions: string[] = [];
  const user = { id: 'u1', username: 'ana', email: 'ana@test.com' };
  const token = 'jwt-e2e-token';
  await page.addInitScript(
    ({ user, token }) => {
      localStorage.setItem('auth_token', token);
      localStorage.setItem('auth_user', JSON.stringify(user));
    },
    { user, token },
  );
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { user } }));
  await page.route(/\/api\/works(?:\/[^/?]+)?(?:\?|$)/, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const id = url.pathname.split('/')[3];
    if (request.method() === 'DELETE' && id) {
      expect(request.headers().authorization).toBe('Bearer ' + token);
      deletions.push(id);
      const status = await deleteStatus(deletions.length);
      if (status === 200 || status === 404) {
        const index = works.findIndex((entry) => entry.id === id);
        if (index >= 0) works.splice(index, 1);
      }
      return route.fulfill({ status, json: { message: 'Respuesta del borrado' } });
    }
    if (request.method() === 'POST' || request.method() === 'PUT') {
      expect(request.headers().authorization).toBe('Bearer ' + token);
      const work = { ...existingWork, ...request.postDataJSON(), id: id ?? '2' };
      saved.push(work);
      if (id) {
        works[works.findIndex((entry) => entry.id === id)] = work;
      } else {
        works.push(work);
      }
      return route.fulfill({
        status: id ? 200 : 201,
        json: { message: id ? 'Obra actualizada correctamente.' : 'Obra creada correctamente.', work },
      });
    }
    if (id) {
      const work = works.find((entry) => entry.id === id);
      return work
        ? route.fulfill({ json: { work } })
        : route.fulfill({ status: 404, json: { message: 'La obra no existe.' } });
    }
    const currentPage = Number(url.searchParams.get('page')) || 1;
    const limit = Number(url.searchParams.get('limit')) || 6;
    const title = url.searchParams.get('title')?.toLowerCase() ?? '';
    const filtered = works.filter((work) => work.title.toLowerCase().includes(title));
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
  return { saved, deletions };
}

async function openEditForm(page: Page) {
  await page.goto('/tabs/works');
  await page.getByRole('button', { name: /Obra original/ }).click();
  await page.getByRole('button', { name: 'Acciones de la obra' }).click();
  await page.locator('ion-action-sheet').getByRole('button', { name: 'Editar', exact: true }).click();
  await expect(page).toHaveURL('/tabs/works/1/edit');
}

test('crear una obra muestra el aviso y conserva el filtro del catálogo', async ({ page }) => {
  const { saved } = await mockWorks(page);
  await page.goto('/tabs/works');
  const catalogue = page.getByTestId('works-catalogue');
  await catalogue.getByPlaceholder('Buscar por título').fill('original');
  await expect(catalogue.locator('ion-card')).toHaveCount(1);

  await page.getByTestId('create-work-fab').click();
  await expect(page).toHaveURL('/tabs/works/new');
  const form = page.getByTestId('work-form');
  await form.getByRole('textbox', { name: 'Título' }).fill('Nueva obra E2E');
  await form.locator('ion-select').click();
  await page.getByRole('radio', { name: 'Libro' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await form.getByRole('textbox', { name: 'Género' }).fill('Ciencia ficción');
  await form.getByRole('spinbutton', { name: 'Año de lanzamiento' }).fill('2023');
  await form.getByRole('textbox', { name: 'Extensión (páginas)' }).fill('300 páginas');
  await form.getByRole('textbox', { name: 'Sinopsis' }).fill('Sinopsis de la nueva obra creada.');
  await form.getByRole('button', { name: 'Crear obra' }).click();

  await expect(page).toHaveURL('/tabs/works/2');
  await expect(page.locator('ion-toast')).toContainText('Obra creada');
  await expect(page.locator('ion-card-title').getByText('Nueva obra E2E')).toBeVisible();
  expect(saved).toEqual([
    expect.objectContaining({ title: 'Nueva obra E2E', release_year: 2023, type: 'book', duration: '300 páginas' }),
  ]);

  await page.locator('ion-back-button:visible').click();
  await expect(page).toHaveURL('/tabs/works');
  await expect(catalogue.getByPlaceholder('Buscar por título')).toHaveValue('original');
  await expect(catalogue.locator('ion-card')).toHaveCount(1);
  await catalogue.getByRole('button', { name: 'Restablecer filtros' }).click();
  await expect(catalogue.getByText('Nueva obra E2E', { exact: true })).toBeVisible();
});

test('editar una obra actualiza la ficha y el catálogo', async ({ page }) => {
  const { saved } = await mockWorks(page);
  await openEditForm(page);
  const title = page.getByTestId('work-form').getByRole('textbox', { name: 'Título' });
  await expect(title).toHaveValue('Obra original');
  await title.fill('Obra editada E2E');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();

  await expect(page).toHaveURL('/tabs/works/1');
  await expect(page.locator('ion-toast')).toContainText('Obra actualizada');
  await expect(page.locator('ion-title').getByText('Obra editada E2E')).toBeVisible();
  expect(saved).toEqual([expect.objectContaining({ title: 'Obra editada E2E', id: '1' })]);
  await page.getByRole('banner').filter({ hasText: 'Obra editada E2E' }).locator('ion-back-button').click();
  await expect(page).toHaveURL('/tabs/works');
  await expect(page.getByTestId('works-catalogue').getByText('Obra editada E2E', { exact: true })).toBeVisible();
});

test('la validación muestra errores por campo y bloquea el envío', async ({ page }) => {
  const { saved } = await mockWorks(page);
  await page.goto('/tabs/works/new');
  const form = page.getByTestId('work-form');
  const submit = form.getByRole('button', { name: 'Crear obra' });
  await submit.click();
  for (const field of ['title', 'type', 'genre', 'release_year', 'duration', 'synopsis']) {
    await expect(form.getByTestId(field + '-error')).toBeVisible();
  }

  const year = form.getByRole('spinbutton', { name: 'Año de lanzamiento' });
  await year.fill('2000.5');
  await submit.click();
  await expect(form.getByTestId('release_year-error')).toContainText('número entero');
  await year.fill('2101');
  await expect(form.getByTestId('release_year-error')).toContainText('entre 1800 y 2100');
  await year.fill('2100');
  await expect(form.getByTestId('release_year-error')).toHaveCount(0);
  expect(saved).toHaveLength(0);
});

test('el formulario pregunta una vez al abandonar cambios sin guardar', async ({ page }) => {
  const { saved } = await mockWorks(page);
  await openEditForm(page);
  const form = page.getByTestId('work-form');
  const title = form.getByRole('textbox', { name: 'Título' });
  await expect(title).toHaveValue('Obra original');
  await title.fill('Obra modificada sin guardar');
  const dialogs: string[] = [];
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message());
    if (dialogs.length === 1) await dialog.dismiss();
    else await dialog.accept();
  });

  await form.getByRole('button', { name: 'Cancelar' }).click();
  await expect.poll(() => dialogs.length).toBe(1);
  await expect(page).toHaveURL('/tabs/works/1/edit');
  await expect(title).toHaveValue('Obra modificada sin guardar');

  await page.locator('ion-back-button:visible').click();
  await expect(page).toHaveURL('/tabs/works/1');
  expect(dialogs).toEqual(Array(2).fill('Tienes cambios sin guardar. ¿Seguro que quieres salir?'));
  expect(saved).toHaveLength(0);
});

async function openDeleteAlert(page: Page) {
  await page.getByRole('button', { name: 'Acciones de la obra' }).click();
  await page.locator('ion-action-sheet').getByRole('button', { name: 'Eliminar obra' }).click();
  const alert = page.getByRole('alertdialog');
  await expect(alert).toContainText('Obra original');
  await expect(alert).toContainText('La eliminación es irreversible');
  await expect(alert).toContainText('debates');
  return alert;
}

test('cancela el borrado y después elimina desde un catálogo filtrado en modo oscuro', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  let finishDelete!: () => void;
  const waitForDelete = new Promise<void>((resolve) => (finishDelete = resolve));
  const { deletions } = await mockWorks(page, async () => {
    await waitForDelete;
    return 200;
  });
  await page.goto('/tabs/works');
  const catalogue = page.getByTestId('works-catalogue');
  const search = catalogue.getByPlaceholder('Buscar por título');
  await search.fill('original');
  await catalogue.getByRole('button', { name: /Obra original/ }).click();

  const alert = await openDeleteAlert(page);
  await alert.getByRole('button', { name: 'Cancelar' }).click();
  await expect(alert).toHaveCount(0);
  expect(deletions).toHaveLength(0);
  await expect(page.locator('ion-title').getByText('Obra original')).toBeVisible();

  await openDeleteAlert(page);
  await alert.getByRole('button', { name: 'Eliminar', exact: true }).click();
  try {
    await expect(page.getByRole('status').filter({ hasText: 'Eliminando obra' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Acciones de la obra' })).toBeDisabled();
    await expect.poll(() => deletions).toEqual(['1']);
  } finally {
    finishDelete();
  }

  await expect(page).toHaveURL('/tabs/works');
  await expect(page.locator('ion-toast')).toContainText('Obra eliminada correctamente.');
  await expect(search).toHaveValue('original');
  await expect(catalogue.getByText('No hay obras que coincidan con los filtros.')).toBeVisible();
  await expect(page.locator('ion-back-button[default-href="/tabs/works"]')).toBeHidden();
  await page.goForward();
  await expect(page).toHaveURL('/tabs/works/1');
  await expect(page.getByRole('alert')).toContainText('Obra no encontrada');
  await expect(page.getByRole('button', { name: 'Acciones de la obra' })).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL('/tabs/works');
});

test('avisa de que la obra ya no existe y vuelve al catálogo desde un enlace directo', async ({ page }) => {
  await mockWorks(page, () => 404);
  await page.goto('/tabs/works/1');
  const alert = await openDeleteAlert(page);
  await alert.getByRole('button', { name: 'Eliminar', exact: true }).click();

  await expect(page).toHaveURL('/tabs/works');
  await expect(page.locator('ion-toast')).toContainText('La obra ya no existe.');
  await expect(page.getByTestId('works-catalogue').getByText('Todavía no hay obras en el catálogo.')).toBeVisible();
  await page.goto('/tabs/works/1');
  await expect(page.getByRole('alert')).toContainText('Obra no encontrada');
});

test('un 401 durante el borrado limpia la sesión y conserva la ficha pública', async ({ page }) => {
  const { deletions } = await mockWorks(page, () => 401);
  await page.goto('/tabs/works/1');
  const alert = await openDeleteAlert(page);
  await alert.getByRole('button', { name: 'Eliminar', exact: true }).click();

  await expect(page.getByRole('alert')).toContainText('Tu sesión ha caducado');
  await expect(page).toHaveURL('/tabs/works/1');
  await expect(page.locator('ion-title').getByText('Obra original')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Acciones de la obra' })).toHaveCount(0);
  expect(await page.evaluate(() => [localStorage.getItem('auth_token'), localStorage.getItem('auth_user')])).toEqual([
    null,
    null,
  ]);
  expect(deletions).toEqual(['1']);
});

test('un fallo del servidor conserva la obra y permite reintentar con confirmación', async ({ page }) => {
  const { deletions } = await mockWorks(page, (attempt) => (attempt === 1 ? 500 : 200));
  await page.goto('/tabs/works/1');
  const alert = await openDeleteAlert(page);
  const confirm = alert.getByRole('button', { name: 'Eliminar', exact: true });
  await confirm.click();

  await expect(page.getByRole('alert')).toContainText('No se pudo eliminar la obra');
  await expect(page.locator('ion-title').getByText('Obra original')).toBeVisible();
  await page.getByRole('button', { name: 'Reintentar eliminación' }).click();
  await expect(alert).toContainText('Obra original');
  expect(deletions).toEqual(['1']);
  await confirm.click();

  await expect(page).toHaveURL('/tabs/works');
  await expect(page.locator('ion-toast')).toContainText('Obra eliminada correctamente.');
  expect(deletions).toEqual(['1', '1']);
});
