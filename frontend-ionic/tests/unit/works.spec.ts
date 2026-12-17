import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { workService } from '@/services/workService';
import { useWorksStore } from '@/stores/works';
import type { WorksResponse } from '@/types/models';

function response(ids: string[], page: number, totalPages: number): WorksResponse {
  return {
    works: ids.map((id) => ({
      id,
      title: id,
      type: 'book',
      genre: 'Ficción',
      release_year: 1965,
      duration: 200,
      synopsis: 'Sinopsis',
    })),
    pagination: { total: totalPages ? 8 : 0, page, limit: 6, totalPages },
  };
}

describe('useWorksStore', () => {
  beforeEach(() => setActivePinia(createPinia()));
  afterEach(() => vi.restoreAllMocks());

  it('carga páginas sin duplicados y detiene el scroll al final', async () => {
    const get = vi
      .spyOn(workService, 'getWorks')
      .mockResolvedValueOnce(response(['A', 'B'], 1, 2))
      .mockResolvedValueOnce(response(['B', 'C'], 2, 2));
    const store = useWorksStore();

    await store.setFilters({});
    expect(store.hasMore).toBe(true);
    await Promise.all([store.loadMore(), store.loadMore()]);
    expect(store.works.map(({ id }) => id)).toEqual(['A', 'B', 'C']);
    expect(store.pagination.page).toBe(2);
    expect(store.hasMore).toBe(false);
    await store.loadMore();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('descarta una página pendiente de la consulta anterior y conserva las obras de los nuevos filtros', async () => {
    const previousPage = Promise.withResolvers<WorksResponse>();
    const get = vi
      .spyOn(workService, 'getWorks')
      .mockResolvedValueOnce(response(['A'], 1, 2))
      .mockReturnValueOnce(previousPage.promise)
      .mockResolvedValueOnce(response(['Dune'], 1, 1));
    const store = useWorksStore();

    await store.setFilters({});
    const loadMore = store.loadMore();
    const criteria = { title: 'Dune', type: 'book', release_year: '1965' };
    await store.setFilters(criteria);
    previousPage.resolve(response(['B'], 2, 2));
    await loadMore;

    expect(get).toHaveBeenLastCalledWith(expect.objectContaining({ ...criteria, page: 1 }));
    expect(store.works.map(({ id }) => id)).toEqual(['Dune']);
    expect(store.pagination.page).toBe(1);
    expect(store.errorMessage).toBeNull();
  });

  it('ignora el error de una consulta antigua mientras se carga la más reciente', async () => {
    const previous = Promise.withResolvers<WorksResponse>();
    const current = Promise.withResolvers<WorksResponse>();
    vi.spyOn(workService, 'getWorks').mockReturnValueOnce(previous.promise).mockReturnValueOnce(current.promise);
    const store = useWorksStore();

    const first = store.setFilters({ title: 'anterior' });
    const second = store.setFilters({ title: 'actual' });
    previous.reject(new Error('Error anterior'));
    await first;
    expect(store.loading).toBe('initial');
    expect(store.errorMessage).toBeNull();
    current.resolve(response([], 1, 0));
    await second;
    expect(store.hasMore).toBe(false);
  });

  it('reintenta la página fallida y refresca desde la primera con los mismos filtros', async () => {
    const get = vi
      .spyOn(workService, 'getWorks')
      .mockResolvedValueOnce(response(['A'], 1, 2))
      .mockRejectedValueOnce(new Error('Sin conexión'))
      .mockResolvedValueOnce(response(['B'], 2, 2))
      .mockResolvedValueOnce(response(['C'], 1, 1));
    const store = useWorksStore();

    await store.setFilters({ genre: 'Ficción' });
    await store.loadMore();
    expect(store.works.map(({ id }) => id)).toEqual(['A']);
    expect(store.pagination.page).toBe(1);
    expect(store.errorMessage).toContain('No se pudo cargar');
    await store.retry();
    expect(get).toHaveBeenLastCalledWith(expect.objectContaining({ genre: 'Ficción', page: 2 }));
    expect(store.works.map(({ id }) => id)).toEqual(['A', 'B']);
    await store.refresh();
    expect(get).toHaveBeenLastCalledWith(expect.objectContaining({ genre: 'Ficción', page: 1 }));
    expect(store.works.map(({ id }) => id)).toEqual(['C']);
  });
});
