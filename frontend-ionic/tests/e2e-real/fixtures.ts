import { expect, test as base } from '@playwright/test';
import { randomUUID } from 'node:crypto';

import { apiURL } from './environment';

type WorkData = {
  title: string;
  type: string;
  genre: string;
  release_year: number;
  duration: string;
  synopsis: string;
};

export const sampleWork = {
  type: 'book',
  genre: 'Fantasía',
  release_year: 2000,
  duration: '300 páginas',
  synopsis: 'Sinopsis de la obra de prueba.',
};

type TestData = {
  email: string;
  password: string;
  userId: string;
  headers: Record<string, string>;
  trackWork: (id: string) => void;
  createWork: (work: WorkData) => Promise<string>;
};

export const test = base.extend<{ data: TestData }>({
  data: async ({ request }, use) => {
    const email = `qa-${randomUUID()}@example.test`;
    const password = 'PruebasIonic21!';
    const registration = await request.post(`${apiURL}/auth/register`, {
      data: { name: 'Validación móvil', email, password },
    });
    expect(registration.status()).toBe(201);
    const login = await request.post(`${apiURL}/auth/login`, { data: { email, password } });
    expect(login.ok()).toBe(true);
    const { user, token } = await login.json();
    const headers = { Authorization: `Bearer ${token}` };
    const tracked = new Set<string>();

    await use({
      email,
      password,
      userId: user.id,
      headers,
      trackWork: (id) => tracked.add(id),
      async createWork(data) {
        const response = await request.post(`${apiURL}/works`, { data, headers });
        expect(response.status()).toBe(201);
        const { work } = await response.json();
        tracked.add(work.id);
        return work.id;
      },
    });

    for (const id of tracked) {
      const response = await request.delete(`${apiURL}/works/${id}`, { headers });
      expect([200, 404]).toContain(response.status());
    }
  },
});

export { expect };
