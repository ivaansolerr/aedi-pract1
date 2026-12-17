import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { debateService } from '@/services/debateService';
import { DEBATE_NOT_FOUND, useDebatesStore } from '@/stores/debates';
import type { Debate, DebatesResponse } from '@/types/models';

const debate = (id: string): Debate => ({
  id,
  work_id: 'obra',
  user_id: 'autor',
  title: id,
  description: 'Descripción',
  created_at: '2026-12-17T09:00:00Z',
  author_name: 'Ana',
  work_title: 'Dune',
});

const list = (ids: string[], page = 1, totalPages = 1): DebatesResponse => ({
  debates: ids.map(debate),
  pagination: { total: ids.length, page, totalPages, limit: 6 },
});

beforeEach(() => setActivePinia(createPinia()));
afterEach(() => vi.restoreAllMocks());

it('descarta consultas anteriores y deduplica al paginar', async () => {
  const stale = Promise.withResolvers<DebatesResponse>();
  const get = vi
    .spyOn(debateService, 'getDebates')
    .mockReturnValueOnce(stale.promise)
    .mockResolvedValueOnce(list(['primero'], 1, 2))
    .mockResolvedValueOnce(list(['primero', 'segundo'], 2, 2));
  const store = useDebatesStore();
  const original = store.showList();
  await store.showList('obra');
  stale.resolve(list(['obsoleto']));
  await original;
  await Promise.all([store.loadMore(), store.loadMore()]);
  expect(get).toHaveBeenCalledTimes(3);
  expect(get).toHaveBeenLastCalledWith({ work_id: 'obra', page: 2, limit: 6 });
  expect(store.debates.map(({ id }) => id)).toEqual(['primero', 'segundo']);
  expect(store.hasMore).toBe(false);
});

it('actualiza el filtro después de publicar y recupera solo el listado ante un fallo tras borrar', async () => {
  const get = vi
    .spyOn(debateService, 'getDebates')
    .mockResolvedValueOnce(list(['propio'], 1, 2))
    .mockResolvedValueOnce(list(['segundo'], 2, 2))
    .mockResolvedValueOnce(list(['propio'], 1, 2))
    .mockResolvedValueOnce(list(['segundo'], 2, 2))
    .mockRejectedValueOnce(new Error('Sin conexión'))
    .mockResolvedValueOnce(list(['segundo']));
  vi.spyOn(debateService, 'createDebateForWork').mockResolvedValue({ ...debate('nuevo'), work_id: 'otra' });
  const remove = vi.spyOn(debateService, 'deleteDebate').mockResolvedValue({ message: 'Eliminado' });
  vi.spyOn(debateService, 'getDebateById').mockResolvedValue(debate('propio'));
  const store = useDebatesStore();
  await store.showList('obra');
  await store.loadMore();
  await store.createDebate('otra', debate('nuevo'));
  expect(store.debates.map(({ id }) => id)).toEqual(['propio', 'segundo']);
  expect(store.pagination.page).toBe(2);

  await store.fetchDetail('propio');
  await expect(store.deleteDebate('propio')).resolves.toBe('deleted');
  expect(store.debates.map(({ id }) => id)).toEqual(['segundo']);
  expect(store.detail).toBeNull();
  expect(store.detailError).toBe(DEBATE_NOT_FOUND);
  expect(store.listError).toContain('No se pudieron cargar');
  await store.retry();
  expect(remove).toHaveBeenCalledTimes(1);
  expect(store.pagination.page).toBe(1);
  expect(store.hasMore).toBe(false);
  expect(get.mock.calls.every(([query]) => query.work_id === 'obra')).toBe(true);
});

it('no repite un borrado en curso y rechaza el resultado pendiente de la ficha borrada', async () => {
  const pending = Promise.withResolvers<Debate>();
  const removal = Promise.withResolvers<{ message: string }>();
  vi.spyOn(debateService, 'getDebateById').mockReturnValue(pending.promise);
  const remove = vi.spyOn(debateService, 'deleteDebate').mockReturnValue(removal.promise);
  const store = useDebatesStore();
  const detail = store.fetchDetail('propio');
  const write = store.deleteDebate('propio');
  await expect(store.deleteDebate('propio')).resolves.toBeNull();
  removal.resolve({ message: 'Eliminado' });
  await write;
  pending.resolve(debate('propio'));
  await detail;
  expect(store.detail).toBeNull();
  expect(remove).toHaveBeenCalledTimes(1);
});
