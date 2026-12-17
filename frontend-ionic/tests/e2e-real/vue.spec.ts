import { randomUUID } from 'node:crypto';

import { apiURL } from './environment';
import { expect, sampleWork, test } from './fixtures';

test('Vue anterior: login y CRUD de obras contra Express', async ({ page, request, data }) => {
  const title = 'Regresión Vue ' + randomUUID();
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill(data.email);
  await page.getByPlaceholder('Tu contraseña').fill(data.password);
  await page.getByRole('button', { name: 'Entrar a la plataforma' }).click();
  await expect(page).not.toHaveURL('/login');
  await page.goto('/works/new');

  await page.locator('#work-title').fill(title);
  await page.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Libro' }).click();
  await page.locator('#work-genre').fill(sampleWork.genre);
  await page.locator('#work-year').fill(String(sampleWork.release_year));
  await page.locator('#work-duration').fill(sampleWork.duration);
  await page.locator('#work-synopsis').fill(sampleWork.synopsis);
  const created = page.waitForResponse(
    (response) => response.url() === `${apiURL}/works` && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Crear Obra' }).click();
  const creation = await created;
  expect(creation.status()).toBe(201);
  const { work } = await creation.json();
  data.trackWork(work.id);
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Editar obra' }).click();
  await expect(page.locator('#work-title')).toHaveValue(title);
  await page.locator('#work-title').fill(title + ' revisada');
  await page.getByRole('button', { name: 'Guardar Cambios' }).click();
  await expect(page.getByRole('heading', { name: title + ' revisada', exact: true })).toBeVisible();
  expect((await (await request.get(`${apiURL}/works/${work.id}`)).json()).work.title).toBe(title + ' revisada');

  await page.getByRole('button', { name: 'Eliminar obra' }).click();
  await page.getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page).toHaveURL('/works');
  expect((await request.get(`${apiURL}/works/${work.id}`)).status()).toBe(404);
});
