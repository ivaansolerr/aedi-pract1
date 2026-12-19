import type { Page, Response } from '@playwright/test';
import { createHmac, randomUUID } from 'node:crypto';

import { apiURL, backendURL, testJwtSecret } from './environment';
import { expect, sampleWork, test } from './fixtures';

function responseFor(page: Page, method: string, url: string): Promise<Response> {
  return page.waitForResponse((response) => response.url() === url && response.request().method() === method);
}

async function submitLogin(page: Page, email: string, password: string): Promise<Response> {
  await page.getByPlaceholder('ejemplo@test.com').fill(email);
  await page.getByPlaceholder('Introduce tu contraseña').fill(password);
  const response = responseFor(page, 'POST', `${apiURL}/auth/login`);
  await page.getByTestId('login-submit-button').click();
  return response;
}

async function selectBook(page: Page, select: ReturnType<Page['locator']>) {
  await select.click();
  await page.getByRole('radio', { name: 'Libro' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
}

function contrastRatio(colors: string[]): number {
  const luminance = (rgb: string) =>
    rgb
      .match(/\d+/g)!
      .slice(0, 3)
      .map((part) => {
        const value = Number(part) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      })
      .reduce((sum, component, index) => sum + component * [0.2126, 0.7152, 0.0722][index], 0);
  const [light, dark] = colors.map(luminance).sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

async function openDeleteAlert(page: Page) {
  await page.getByRole('button', { name: 'Acciones de la obra' }).click();
  await page.locator('ion-action-sheet').getByRole('button', { name: 'Eliminar obra' }).click();
  return page.getByRole('alertdialog');
}

test('API real: salud, catálogo y ficha públicos, guardias y escrituras sin JWT', async ({ page, request, data }) => {
  const title = 'Ficha pública ' + randomUUID();
  const id = await data.createWork({ ...sampleWork, title });

  const health = responseFor(page, 'GET', `${backendURL}/health`);
  await page.goto('/tabs/home');
  expect((await health).status()).toBe(200);
  await expect(page.getByTestId('backend-status-card')).toContainText('Backend conectado');
  await page.getByRole('tab', { name: 'Obras' }).click();
  const catalogue = page.getByTestId('works-catalogue');
  await catalogue.getByPlaceholder('Buscar por título').fill(title);
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toHaveCount(0);
  await catalogue.locator('ion-list').getByText(title, { exact: true }).click();
  await expect(page).toHaveURL(`/tabs/works/${id}`);
  await expect(page.locator('ion-title').getByText(title, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(sampleWork.duration, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Acciones de la obra' })).toHaveCount(0);

  for (const path of ['/tabs/works/new', `/tabs/works/${id}/edit`, '/tabs/account/session']) {
    await page.goto(path);
    await expect(page).toHaveURL('/login?redirect=' + path);
  }

  const create = await request.post(`${apiURL}/works`, { data: { ...sampleWork, title } });
  const update = await request.put(`${apiURL}/works/${id}`, { data: { ...sampleWork, title: 'Cambio rechazado' } });
  const remove = await request.delete(`${apiURL}/works/${id}`);
  expect([create.status(), update.status(), remove.status()]).toEqual([401, 401, 401]);
  const after = await request.get(`${apiURL}/works`, { params: { title } });
  expect((await after.json()).works).toEqual([expect.objectContaining({ id, title })]);
});

test('API real: login incorrecto, sesión persistente y cierre desde Obras', async ({ page, data }) => {
  await page.goto('/tabs/account/session');
  expect((await submitLogin(page, data.email, 'Contraseña incorrecta')).status()).toBe(401);
  await expect(page.getByTestId('login-error-banner')).toContainText('Credenciales incorrectas');
  expect((await submitLogin(page, data.email, data.password)).status()).toBe(200);
  await expect(page).toHaveURL('/tabs/account/session');
  await expect(page.getByTestId('private-session-card')).toBeVisible();
  const profile = responseFor(page, 'GET', `${apiURL}/auth/me`);
  await page.reload();
  expect((await profile).status()).toBe(200);
  await page.getByRole('tab', { name: 'Obras' }).click();
  await expect(page).toHaveURL('/tabs/works');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL('/login');
  await expect(page.getByTestId('login-submit-button')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('auth_token'))).toBeNull();
  await page.goBack();
  await expect(page.getByTestId('private-session-card')).not.toBeVisible();
  await page.goto('/tabs/account/session');
  await expect(page).toHaveURL('/login?redirect=/tabs/account/session');
});

test('API real: un JWT caducado al borrar limpia la sesión y conserva la ficha', async ({ page, request, data }) => {
  const id = await data.createWork({ ...sampleWork, title: 'Obra con sesión caducada' });
  await page.goto('/login');
  await submitLogin(page, data.email, data.password);
  await expect(page).toHaveURL('/tabs/account');
  await page.goto(`/tabs/works/${id}`);
  const alert = await openDeleteAlert(page);

  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const claims = [
    encode({ alg: 'HS256', typ: 'JWT' }),
    encode({ id: data.userId, exp: Math.floor(Date.now() / 1000) - 60 }),
  ].join('.');
  const expired = claims + '.' + createHmac('sha256', testJwtSecret).update(claims).digest('base64url');
  await page.evaluate((token) => localStorage.setItem('auth_token', token), expired);

  const rejected = responseFor(page, 'DELETE', `${apiURL}/works/${id}`);
  await alert.getByRole('button', { name: 'Eliminar', exact: true }).click();
  expect((await rejected).status()).toBe(401);
  await expect(page.getByRole('alert')).toContainText('Tu sesión ha caducado');
  await expect(page.getByRole('button', { name: 'Acciones de la obra' })).toHaveCount(0);
  expect(await page.evaluate(() => [localStorage.getItem('auth_token'), localStorage.getItem('auth_user')])).toEqual([
    null,
    null,
  ]);
  expect((await request.get(`${apiURL}/works/${id}`)).status()).toBe(200);
});

test('API real: filtros, paginación, refresco, pestañas e historial', async ({ page, data }) => {
  const prefix = 'Catálogo ' + randomUUID();
  for (let index = 1; index <= 7; index++) {
    await data.createWork({ ...sampleWork, title: `${prefix} ${index}` });
  }
  await data.createWork({ ...sampleWork, title: `${prefix} excluida`, release_year: 2001 });

  await page.goto('/tabs/works');
  const catalogue = page.getByTestId('works-catalogue');
  const cards = catalogue.locator('ion-card');
  const search = catalogue.getByPlaceholder('Buscar por título');
  await search.fill(prefix);
  await selectBook(page, catalogue.locator('ion-select'));
  await catalogue.getByRole('textbox', { name: 'Género' }).fill(sampleWork.genre);
  await catalogue.getByRole('spinbutton', { name: 'Año de lanzamiento' }).fill('2000');

  const filtered = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.searchParams.get('title') === prefix && url.searchParams.get('release_year') === '2000';
  });
  await catalogue.getByRole('button', { name: 'Aplicar filtros' }).click();
  const first = await filtered;
  expect(first.status()).toBe(200);
  expect(Object.fromEntries(new URL(first.url()).searchParams)).toEqual({
    title: prefix,
    type: 'book',
    genre: sampleWork.genre,
    release_year: '2000',
    page: '1',
    limit: '6',
  });
  expect((await first.json()).pagination).toMatchObject({ total: 7, totalPages: 2 });
  await expect(cards).toHaveCount(6);
  const scroll = page.locator('ion-content .inner-scroll');
  await scroll.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(cards).toHaveCount(7);
  const titles = await cards.locator('ion-card-title').allTextContents();
  expect(new Set(titles).size).toBe(7);
  expect(titles.every((title) => title.startsWith(prefix))).toBe(true);
  await expect(catalogue.getByText(`${prefix} excluida`, { exact: true })).toHaveCount(0);

  await page.getByRole('tab', { name: 'Inicio' }).click();
  await page.getByRole('tab', { name: 'Obras' }).click();
  await expect(search).toHaveValue(prefix);
  await expect(cards).toHaveCount(7);
  await cards.last().click();
  await expect(page).toHaveURL(/\/tabs\/works\/[^/]+$/);
  await page.locator('ion-back-button:visible').click();
  await expect(page).toHaveURL('/tabs/works');
  await expect(cards).toHaveCount(7);
  await expect(catalogue.getByRole('spinbutton', { name: 'Año de lanzamiento' })).toHaveValue('2000');
  await cards.first().click();
  await expect(page).toHaveURL(/\/tabs\/works\/[^/]+$/);
  await page.goBack();
  await expect(page).toHaveURL('/tabs/works');
  await expect(cards).toHaveCount(7);

  await data.createWork({ ...sampleWork, title: `${prefix} nueva` });
  const refresh = page.waitForResponse((response) => {
    const query = new URL(response.url()).searchParams;
    return query.get('title') === prefix && query.get('release_year') === '2000' && query.get('page') === '1';
  });
  await page
    .locator('.ion-page:has(> ion-content [data-testid="works-catalogue"]) ion-refresher')
    .dispatchEvent('ionRefresh');
  expect((await (await refresh).json()).pagination.total).toBe(8);
  await expect(search).toHaveValue(prefix);
});

test('API real: validación, creación, consulta, edición y borrado en Ionic', async ({ page, request, data }) => {
  const title = 'CRUD Ionic ' + randomUUID();
  await page.goto('/tabs/works/new');
  await submitLogin(page, data.email, data.password);
  const form = page.getByTestId('work-form');
  const createButton = form.getByRole('button', { name: 'Crear obra' });
  const creationRequests: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url() === `${apiURL}/works`) {
      creationRequests.push(request.url());
    }
  });
  await createButton.click();
  await expect(form.getByTestId('title-error')).toBeVisible();
  await expect(form.getByTestId('release_year-error')).toBeVisible();
  expect(creationRequests).toHaveLength(0);

  await form.getByRole('textbox', { name: 'Título' }).fill(title);
  await selectBook(page, form.locator('ion-select'));
  await form.getByRole('textbox', { name: 'Género' }).fill(sampleWork.genre);
  await form.getByRole('spinbutton', { name: 'Año de lanzamiento' }).fill('2000');
  await form.getByRole('textbox', { name: 'Extensión (páginas)' }).fill(sampleWork.duration);
  await form.getByRole('textbox', { name: 'Sinopsis' }).fill(sampleWork.synopsis);
  const created = responseFor(page, 'POST', `${apiURL}/works`);
  await createButton.click();
  const creation = await created;
  expect(creation.status()).toBe(201);
  expect(creationRequests).toHaveLength(1);
  const { work } = await creation.json();
  data.trackWork(work.id);
  const detailURL = `${apiURL}/works/${work.id}`;
  await expect(page.locator('ion-title').getByText(title, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Acciones de la obra' }).click();
  await page.locator('ion-action-sheet').getByRole('button', { name: 'Editar', exact: true }).click();
  const titleInput = form.getByRole('textbox', { name: 'Título' });
  await expect(titleInput).toHaveValue(title);
  await titleInput.fill(title + ' revisada');
  const edited = responseFor(page, 'PUT', detailURL);
  await form.getByRole('button', { name: 'Guardar cambios' }).click();
  expect((await edited).status()).toBe(200);
  await expect(page.locator('ion-title').getByText(title + ' revisada', { exact: true })).toBeVisible();
  expect((await (await request.get(detailURL)).json()).work.title).toBe(title + ' revisada');

  const alert = await openDeleteAlert(page);
  await expect(alert).toContainText(title + ' revisada');
  await alert.getByRole('button', { name: 'Cancelar' }).click();
  await expect(alert).toHaveCount(0);
  expect((await request.get(detailURL)).status()).toBe(200);
  await openDeleteAlert(page);
  const deleted = responseFor(page, 'DELETE', detailURL);
  await alert.getByRole('button', { name: 'Eliminar', exact: true }).click();
  expect((await deleted).status()).toBe(200);
  await expect(page).toHaveURL('/tabs/works');
  const toast = page.locator('ion-toast');
  await expect(toast).toContainText('Obra eliminada');
  const toastColors = await toast.evaluate((element) => {
    const message = element.shadowRoot?.querySelector('.toast-message');
    const background = element.shadowRoot?.querySelector('.toast-wrapper');
    if (!message || !background) throw new Error('Falta el mensaje o el fondo de IonToast');
    return [getComputedStyle(message).color, getComputedStyle(background).backgroundColor];
  });
  expect(contrastRatio(toastColors)).toBeGreaterThanOrEqual(4.5);
  expect((await request.get(detailURL)).status()).toBe(404);
  await page.goto(`/tabs/works/${work.id}`);
  await expect(page.getByRole('alert')).toContainText('Obra no encontrada');
});

test('API real: desconexión del navegador y recuperación sin simular respuestas HTTP', async ({
  page,
  context,
  data,
}) => {
  const id = await data.createWork({ ...sampleWork, title: 'Ficha para reintentar' });
  await page.goto('/tabs/works');
  await expect(page.getByText('Ficha para reintentar', { exact: true })).toBeVisible();
  await context.setOffline(true);
  try {
    await page.getByText('Ficha para reintentar', { exact: true }).click();
    await expect(page).toHaveURL(`/tabs/works/${id}`);
    await expect(page.getByRole('alert')).toContainText('No se pudo cargar la obra');
  } finally {
    await context.setOffline(false);
  }
  const retried = responseFor(page, 'GET', `${apiURL}/works/${id}`);
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  expect((await retried).status()).toBe(200);
  await expect(page.locator('ion-title').getByText('Ficha para reintentar', { exact: true })).toBeVisible();
});

for (const layout of [
  { width: 320, height: 640, colorScheme: 'light' },
  { width: 900, height: 430, colorScheme: 'dark' },
] as const) {
  test(`Ionic: ancho ${layout.width}, orientación y tema ${layout.colorScheme}`, async ({ page, data }) => {
    await page.setViewportSize({ width: layout.width, height: layout.height });
    await page.emulateMedia({ colorScheme: layout.colorScheme });
    const title = 'Ficha de validación visual con un título de obra deliberadamente largo';
    const id = await data.createWork({ ...sampleWork, title });

    async function expectContentFits(selector: string) {
      const content = page.locator(`${selector} ion-content .inner-scroll`);
      await expect(content).toBeVisible();
      const overflow = await content.evaluate((element) => element.scrollWidth - element.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    }

    await page.goto('/tabs/works');
    await expect(page.getByPlaceholder('Buscar por título')).toBeVisible();
    await expectContentFits('.ion-page:has([data-testid="works-catalogue"])');

    await page.goto(`/tabs/works/${id}`);
    await expect(page.locator('ion-card-title').getByText(title, { exact: true })).toBeVisible();
    await expectContentFits('.ion-page:has(.work-detail)');

    await page.goto('/tabs/works/new');
    await submitLogin(page, data.email, data.password);
    const form = page.getByTestId('work-form');
    for (const name of ['Título', 'Género', 'Duración / Extensión', 'Sinopsis']) {
      await expect(form.getByRole('textbox', { name, exact: true })).toBeVisible();
    }
    await expect(form.getByRole('spinbutton', { name: 'Año de lanzamiento' })).toBeVisible();
    const titleField = form.getByRole('textbox', { name: 'Título', exact: true, disabled: false });
    await titleField.focus();
    await expect(titleField).toBeFocused();
    const submit = form.getByRole('button', { name: 'Crear obra' });
    await submit.scrollIntoViewIfNeeded();
    const box = await submit.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(24);
    expect(box?.height).toBeGreaterThanOrEqual(24);
    await expectContentFits('.ion-page:has([data-testid="work-form"])');
    await submit.click();
    const error = form.getByTestId('title-error');
    await expect(error).toBeVisible();
    const colors = await error.evaluate((element) => {
      const background = element.closest('ion-content')?.shadowRoot?.querySelector('#background-content');
      if (!background) throw new Error('Falta el fondo de IonContent');
      return [getComputedStyle(element).color, getComputedStyle(background).backgroundColor];
    });
    expect(contrastRatio(colors)).toBeGreaterThanOrEqual(4.5);
  });
}
