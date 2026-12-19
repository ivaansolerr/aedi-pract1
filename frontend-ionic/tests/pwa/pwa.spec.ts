import { expect, test as base } from '@playwright/test';
import type { Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

import { apiURL, pwaURL } from './environment';

const test = base.extend<{ account: { email: string; password: string; token: string } }>({
  account: async ({ request }, use) => {
    const email = `pwa-${randomUUID()}@example.test`;
    const password = 'PruebasPWA23!';
    const registration = await request.post(`${apiURL}/auth/register`, {
      data: { name: 'Validación PWA', email, password },
    });
    expect(registration.status()).toBe(201);
    const login = await request.post(`${apiURL}/auth/login`, { data: { email, password } });
    expect(login.ok()).toBe(true);
    const { token } = await login.json();
    await use({ email, password, token });
  },
});

async function waitForWorker(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
}

async function login(page: Page, account: { email: string; password: string }): Promise<void> {
  await page.getByPlaceholder('ejemplo@test.com').fill(account.email);
  await page.getByPlaceholder('Introduce tu contraseña').fill(account.password);
  await page.getByTestId('login-submit-button').click();
}

test.beforeEach(async ({ request }) => {
  expect((await request.post(`${pwaURL}/_test/release-1`)).status()).toBe(204);
});

test('manifiesto, iconos e interfaz disponibles para arrancar sin conexión', async ({ page, context, request }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/login');
  await expect(page.getByTestId('login-submit-button')).toBeVisible();
  await waitForWorker(page);
  const manifestLink = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestLink).toBeTruthy();
  const response = await request.get(new URL(manifestLink!, pwaURL).href);
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    name: 'Debates de Ficción',
    short_name: 'Debates',
    display: 'standalone',
    start_url: '/',
    scope: '/',
  });
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192' }),
      expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
    ]),
  );
  for (const icon of manifest.icons) {
    const image = await request.get(new URL(icon.src, pwaURL).href);
    expect(image.headers()['content-type']).toContain('image/png');
    expect(image.ok()).toBe(true);
  }

  await context.setOffline(true);
  await page.goto('/');
  await expect(page).toHaveURL('/login');
  await expect(page.getByTestId('login-submit-button')).toBeVisible();
  await page.goto('/tabs/debates');
  await expect(page.getByRole('heading', { name: 'Debates', exact: true })).toBeVisible();
  await expect(page.getByText('No se pudieron cargar los debates.', { exact: false })).toBeVisible();
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await expect(page.getByText('Todavía no hay debates.')).toBeVisible();
});

test('la caché excluye la API privada y un guardado sin red conserva el formulario', async ({
  page,
  context,
  request,
  account,
}) => {
  await page.goto('/login');
  await waitForWorker(page);
  await expect(page.getByTestId('fill-demo-button')).toHaveCount(0);
  await login(page, account);
  await expect(page.getByTestId('account-authenticated-card')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('account-authenticated-card')).toBeVisible();
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    const cachedKeys = await Promise.all(
      keys.map(async (key) => (await (await caches.open(key)).keys()).map((entry) => entry.url)),
    );
    return cachedKeys.flat();
  });
  expect(cached.length).toBeGreaterThan(0);
  expect(cached.every((value) => new URL(value).origin === pwaURL)).toBe(true);
  expect(cached.some((value) => /\/(api|health)(\/|$)/.test(new URL(value).pathname))).toBe(false);

  await page.goto('/tabs/works/new');
  await context.setOffline(true);
  await page.reload();
  const form = page.getByTestId('work-form');
  await expect(form).toBeVisible();
  const title = 'Obra PWA ' + randomUUID();
  await form.getByRole('textbox', { name: 'Título' }).fill(title);
  await form.locator('ion-select').click();
  await page.getByRole('radio', { name: 'Libro' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await form.getByRole('textbox', { name: 'Género' }).fill('Fantasía');
  await form.getByRole('spinbutton', { name: 'Año de lanzamiento' }).fill('2000');
  await form.getByRole('textbox', { name: /Extensión/ }).fill('120 páginas');
  await form.getByRole('textbox', { name: 'Sinopsis' }).fill('Una obra guardada para verificar la PWA.');
  await form.getByRole('button', { name: 'Crear obra' }).click();
  await expect(form.getByRole('alert')).toBeVisible();
  await expect(form.getByRole('textbox', { name: 'Título' })).toHaveValue(title);
  const results = `${apiURL}/works?title=${encodeURIComponent(title)}`;
  expect((await (await request.get(results)).json()).works).toHaveLength(0);

  await context.setOffline(false);
  await expect.poll(() => page.evaluate(() => Boolean(localStorage.getItem('auth_token')))).toBe(true);
  expect((await (await request.get(results)).json()).works).toHaveLength(0);
  const write = page.waitForResponse(
    (response) => response.url() === `${apiURL}/works` && response.request().method() === 'POST',
  );
  await form.getByRole('button', { name: 'Crear obra' }).click();
  const response = await write;
  expect(response.status()).toBe(201);
  const { work } = await response.json();
  await expect(page).toHaveURL(`/tabs/works/${work.id}`);
  await page.evaluate(() => {
    Object.defineProperties(navigator, {
      share: { value: undefined },
      clipboard: { value: { writeText: async (text: string) => sessionStorage.setItem('pwa-shared', text) } },
    });
  });
  await page.getByRole('button', { name: 'Compartir', exact: true }).click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('pwa-shared'))).toBe(`${title}\nFantasía\n2000`);
  expect(
    (
      await request.delete(`${apiURL}/works/${work.id}`, { headers: { Authorization: `Bearer ${account.token}` } })
    ).ok(),
  ).toBe(true);
});

test('avisa de la nueva versión, permite aplazarla y la activa al aceptar', async ({ page, request }) => {
  await page.goto('/');
  await waitForWorker(page);
  expect((await request.post(`${pwaURL}/_test/release-2`)).status()).toBe(204);
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.update();
  });
  const prompt = page.locator('ion-toast').filter({ hasText: 'Hay una nueva versión de Debates de Ficción.' });
  await expect(prompt).toBeVisible();
  await page.getByRole('button', { name: 'Más tarde', exact: true }).click();
  await expect(prompt).not.toBeVisible();
  await expect(
    await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting)),
  ).toBe(true);
  await page.reload();
  await waitForWorker(page);
  await expect(prompt).toBeVisible();
  await page.evaluate(() => {
    sessionStorage.setItem('pwa-test-reloaded', 'no');
    navigator.serviceWorker.addEventListener('controllerchange', () =>
      sessionStorage.setItem('pwa-test-reloaded', 'sí'),
    );
  });
  const reloaded = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Actualizar', exact: true }).click();
  await reloaded;
  await expect(page.getByTestId('login-submit-button')).toBeVisible();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('pwa-test-reloaded'))).toBe('sí');
});

test('el Service Worker prepara la notificación push y el clic abre el debate', async ({ context, page }) => {
  const debateId = randomUUID();
  await page.goto('/');
  await waitForWorker(page);
  const worker = context.serviceWorkers().find((item) => item.url().endsWith('/sw.js'))!;
  const received = await worker.evaluate(async (id) => {
    const registration = Reflect.get(globalThis, 'registration') as ServiceWorkerRegistration;
    const original = registration.showNotification;
    let notification: { title: string; options?: NotificationOptions } | undefined;
    registration.showNotification = async (title, options) => {
      notification = { title, options };
    };
    try {
      const EventType = Reflect.get(globalThis, 'PushEvent');
      const event = new EventType('push', { data: JSON.stringify({ debateId: id }) });
      let display = Promise.resolve();
      event.waitUntil = (pending: Promise<void>) => {
        display = pending;
      };
      globalThis.dispatchEvent(event);
      await display;
      return notification;
    } finally {
      registration.showNotification = original;
    }
  }, debateId);
  expect(received).toMatchObject({ title: 'Debates de Ficción', options: { data: { debateId } } });

  await worker.evaluate(async (id) => {
    const event = new Event('notificationclick');
    let navigation = Promise.resolve();
    Object.assign(event, {
      notification: { data: { debateId: id }, close: () => undefined },
      waitUntil: (pending: Promise<void>) => {
        navigation = pending;
      },
    });
    globalThis.dispatchEvent(event);
    await navigation;
  }, debateId);
  await expect(page).toHaveURL(`/tabs/debates/${debateId}`);
});
