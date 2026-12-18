import type { Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

import { apiURL } from './environment';
import { expect, sampleWork, test } from './fixtures';

async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.getByPlaceholder('ejemplo@test.com').fill(email);
  await page.getByPlaceholder('Introduce tu contraseña').fill(password);
  await page.getByTestId('login-submit-button').click();
  await expect(page).toHaveURL('/tabs/account');
}

test('Express: publica desde la ficha y solo el autor puede cancelar o confirmar el borrado', async ({
  page,
  context,
  request,
  data,
}) => {
  test.slow();
  const title = 'Obra con debate ' + randomUUID();
  const workId = await data.createWork({ ...sampleWork, title });
  await login(page, data.email, data.password);
  await page.goto(`/tabs/works/${workId}`);
  await page.getByRole('link', { name: 'Crear debate' }).click();
  await expect(page).toHaveURL(`/tabs/debates/new?work_id=${workId}`);
  await expect(page.locator('form.debate-form').getByText(title, { exact: true })).toBeVisible();

  const publish = page.getByRole('button', { name: 'Publicar debate' });
  await page.getByRole('textbox', { name: 'Título' }).fill('  AB  ');
  await page.getByRole('textbox', { name: 'Descripción' }).fill('1234');
  await publish.click();
  await expect(page.getByText('El título debe tener al menos tres caracteres.')).toBeVisible();
  await expect(page.getByText('La descripción debe tener al menos cinco caracteres.')).toBeVisible();

  await page.getByRole('textbox', { name: 'Título' }).fill('ABC');
  await page.getByRole('textbox', { name: 'Descripción' }).fill('12345');
  const created = page.waitForResponse(
    (response) => response.url() === `${apiURL}/works/${workId}/debates` && response.request().method() === 'POST',
  );
  await publish.click();
  const response = await created;
  expect(response.status()).toBe(201);
  const { debate } = await response.json();
  expect(debate.user_id).toBe(data.userId);
  const detail = `/tabs/debates/${debate.id}`;
  const endpoint = `${apiURL}/debates/${debate.id}`;
  await expect(page).toHaveURL(`${detail}?work_id=${workId}`);
  await expect(page.getByText(title, { exact: false }).filter({ hasText: 'Por Validación móvil' })).toBeVisible();

  const visitor = await context.browser()!.newContext({ baseURL: new URL(page.url()).origin });
  try {
    const guestPage = await visitor.newPage();
    await guestPage.goto(detail);
    await expect(guestPage.locator('.detail').getByRole('heading', { name: 'ABC', exact: true })).toBeVisible();
    await expect(guestPage.getByRole('button', { name: 'Eliminar debate' })).toHaveCount(0);
    expect((await request.delete(endpoint)).status()).toBe(401);

    const other = { email: `${randomUUID()}@example.test`, password: data.password };
    const register = await request.post(`${apiURL}/auth/register`, { data: { ...other, name: 'Otra cuenta' } });
    expect(register.status()).toBe(201);
    const { token } = await (await request.post(`${apiURL}/auth/login`, { data: other })).json();
    await login(guestPage, other.email, other.password);
    await guestPage.goto(detail);
    await expect(guestPage.locator('.detail').getByRole('heading', { name: 'ABC', exact: true })).toBeVisible();
    await expect(guestPage.getByRole('button', { name: 'Eliminar debate' })).toHaveCount(0);
    expect((await request.delete(endpoint, { headers: { Authorization: `Bearer ${token}` } })).status()).toBe(403);
  } finally {
    await visitor.close();
  }

  const remove = page.getByRole('button', { name: 'Eliminar debate', exact: true });
  const confirm = page.getByRole('alertdialog');
  await remove.click();
  await expect(confirm).toContainText('ABC');
  await expect(confirm).toContainText('comentarios');
  await confirm.getByRole('button', { name: 'Cancelar' }).click();
  await expect(confirm).toHaveCount(0);
  expect((await request.get(endpoint)).status()).toBe(200);
  await remove.click();
  await confirm.getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page).toHaveURL(`/tabs/debates?work_id=${workId}`);
  await expect(page.locator('ion-toast')).toContainText('Debate eliminado correctamente.');
  await expect(page.getByTestId('debates-list').getByText('No hay debates para esta obra.')).toBeVisible();
  expect((await request.get(endpoint)).status()).toBe(404);
  await page.goto(detail);
  await expect(page.getByRole('alert')).toContainText('El debate no existe.');
});

test('Express: selecciona una obra fuera de la primera página y publica desde Debates', async ({ page, data }) => {
  for (let index = 1; index <= 6; index++) {
    await data.createWork({ ...sampleWork, title: `Obra inicial ${index}` });
  }
  const title = 'Obra objetivo ' + randomUUID();
  const workId = await data.createWork({ ...sampleWork, title });
  await login(page, data.email, data.password);
  await page.getByRole('tab', { name: 'Debates' }).click();
  await page.getByRole('link', { name: 'Crear debate' }).click();
  const form = page.locator('form.debate-form');
  await form.getByRole('button', { name: 'Elegir obra' }).click();
  await expect(form.getByText(title, { exact: true })).toHaveCount(0);
  await form.getByRole('button', { name: 'Cargar más obras' }).click();
  await form.getByText(title, { exact: true }).click();
  await form.getByRole('textbox', { name: 'Título' }).fill('Debate desde el listado');
  await form.getByRole('textbox', { name: 'Descripción' }).fill('Descripción desde la pestaña Debates.');
  const created = page.waitForResponse(
    (response) => response.url() === `${apiURL}/works/${workId}/debates` && response.request().method() === 'POST',
  );
  await form.getByRole('button', { name: 'Publicar debate' }).click();
  expect((await created).status()).toBe(201);
  await expect(page.locator('.detail').getByText('Debate desde el listado', { exact: true })).toBeVisible();
});

test('Express: lee comentarios como visitante, sigue el debate y publica desde una segunda cuenta', async ({
  page,
  request,
  data,
}) => {
  const workId = await data.createWork({ ...sampleWork, title: 'Obra con comentarios' });
  const result = await request.post(`${apiURL}/works/${workId}/debates`, {
    headers: data.headers,
    data: { title: 'Debate con comentarios', description: 'Un debate para comprobar el seguimiento.' },
  });
  const { debate } = await result.json();
  const url = `/tabs/debates/${debate.id}`;
  await page.goto(url);
  await expect(page.getByText('Todavía no hay comentarios.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Nuevo comentario' })).toHaveCount(0);
  await login(page, data.email, data.password);
  await page.goto(url);
  await page.getByRole('button', { name: 'Seguir el debate', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Dejar de seguir el debate' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Dejar de seguir el debate' })).toBeVisible();

  const otherEmail = `${randomUUID()}@example.test`;
  expect(
    (
      await request.post(`${apiURL}/auth/register`, {
        data: { name: 'Otra cuenta', email: otherEmail, password: data.password },
      })
    ).status(),
  ).toBe(201);
  const second = await page
    .context()
    .browser()!
    .newContext({ baseURL: new URL(page.url()).origin });
  try {
    const author = await second.newPage();
    await login(author, otherEmail, data.password);
    await author.goto(url);
    await author.getByRole('button', { name: 'Publicar comentario' }).click();
    await expect(author.getByText('Escribe un comentario antes de publicarlo.')).toBeVisible();
    await author.getByRole('textbox', { name: 'Nuevo comentario' }).fill('Un comentario para la seguidora.');
    await author.getByRole('button', { name: 'Publicar comentario' }).click();
    await expect(author.getByText('Un comentario para la seguidora.')).toHaveCount(1);
    await page.reload();
    await expect(page.getByText('Un comentario para la seguidora.')).toBeVisible();
    const response = await request.get(`${apiURL}/notifications`, { headers: data.headers });
    expect(
      (await response.json()).notifications.some((item: { debate_id: string }) => item.debate_id === debate.id),
    ).toBe(true);
    await page.getByRole('button', { name: 'Dejar de seguir el debate' }).click();
    await expect(page.getByRole('button', { name: 'Seguir el debate', exact: true })).toBeVisible();
  } finally {
    await second.close();
  }
});
