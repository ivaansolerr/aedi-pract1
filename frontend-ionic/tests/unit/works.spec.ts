import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { workService } from '@/services/workService';
import { useWorksStore } from '@/stores/works';
import type { WorksResponse, Work } from '@/types/models';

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

function work(id: string): Work {
  return {
    id,
    title: id,
    type: 'book',
    genre: 'Ficción',
    release_year: 1965,
    duration: '200',
    synopsis: 'Sinopsis',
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

  describe('fetchWorkById', () => {
    it('carga obra y expone en currentWork', async () => {
      vi.spyOn(workService, 'getWorkById').mockResolvedValue(work('Dune'));
      const store = useWorksStore();

      await store.fetchWorkById('123');
      expect(store.currentWork).toEqual(work('Dune'));
      expect(store.loadingDetail).toBe(false);
      expect(store.errorDetail).toBeNull();
    });

    it('con 404 setea errorDetail y currentWork = null', async () => {
      vi.spyOn(workService, 'getWorkById').mockRejectedValue({ response: { status: 404 } });
      const store = useWorksStore();

      await store.fetchWorkById('999');
      expect(store.currentWork).toBeNull();
      expect(store.errorDetail).toBe('Obra no encontrada');
      expect(store.loadingDetail).toBe(false);
    });

    it('con error de red setea errorDetail reintentable', async () => {
      vi.spyOn(workService, 'getWorkById').mockRejectedValue(new Error('Network Error'));
      const store = useWorksStore();

      await store.fetchWorkById('123');
      expect(store.currentWork).toBeNull();
      expect(store.errorDetail).toBe('No se pudo cargar la obra. Comprueba tu conexión e inténtalo de nuevo.');
      expect(store.loadingDetail).toBe(false);
    });

    it('navegación rápida entre dos ids: solo la última petición gana', async () => {
      const slow = Promise.withResolvers<Work>();
      const fast = Promise.withResolvers<Work>();
      vi.spyOn(workService, 'getWorkById').mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise);
      const store = useWorksStore();

      const first = store.fetchWorkById('slow');
      const second = store.fetchWorkById('fast');
      slow.resolve(work('slow'));
      fast.resolve(work('fast'));
      await first;
      await second;

      expect(store.currentWork).toEqual(work('fast'));
    });

    it('al cambiar route.params.id sin salir, recarga la nueva obra', async () => {
      const get = vi.spyOn(workService, 'getWorkById').mockResolvedValue(work('first'));
      const store = useWorksStore();

      await store.fetchWorkById('first');
      expect(store.currentWork).toEqual(work('first'));

      get.mockResolvedValue(work('second'));
      await store.fetchWorkById('second');
      expect(get).toHaveBeenCalledTimes(2);
      expect(get).toHaveBeenLastCalledWith('second');
      expect(store.currentWork).toEqual(work('second'));
    });
  });

  describe('createWork', () => {
    it('carga el catálogo actualizado tras crear una obra', async () => {
      const newWork = work('Nueva Obra');
      newWork.id = 'new-123';
      vi.spyOn(workService, 'createWork').mockResolvedValue(newWork);
      vi.spyOn(workService, 'getWorks').mockResolvedValue({
        works: [newWork],
        pagination: { total: 1, page: 1, limit: 6, totalPages: 1 },
      });
      const store = useWorksStore();

      const result = await store.createWork({
        title: 'Nueva Obra',
        type: 'book',
        genre: 'Ficción',
        release_year: 2020,
        duration: '200',
        synopsis: 'Sinopsis nueva.',
      });

      expect(result).toEqual(newWork);
      expect(store.works.map(({ id }) => id)).toEqual(['new-123']);
      expect(store.pagination.total).toBe(1);
      expect(store.saving).toBe(false);
      expect(store.saveError).toBeNull();
    });

    it('con error conserva saving=false y saveError y permite reintentar', async () => {
      vi.spyOn(workService, 'createWork').mockRejectedValue({ response: { data: { message: 'Error del servidor.' } } });
      const store = useWorksStore();

      const result = await store.createWork({
        title: 'Nueva Obra',
        type: 'book',
        genre: 'Ficción',
        release_year: 2020,
        duration: '200',
        synopsis: 'Sinopsis nueva.',
      });

      expect(result).toBeNull();
      expect(store.saving).toBe(false);
      expect(store.saveError).toBe('Error del servidor.');
    });
  });

  describe('updateWork', () => {
    it('conserva los filtros y las páginas cargadas al editar una obra que sale del filtro', async () => {
      const existingWork = work('123');
      const updatedWork = { ...existingWork, genre: 'Drama' };
      const get = vi
        .spyOn(workService, 'getWorks')
        .mockResolvedValueOnce({ ...response(['A'], 1, 2), works: [existingWork, work('A')] })
        .mockResolvedValueOnce(response(['B'], 2, 2))
        .mockResolvedValueOnce(response(['A', 'B'], 1, 2))
        .mockResolvedValueOnce(response(['C'], 2, 2));
      vi.spyOn(workService, 'updateWork').mockResolvedValue(updatedWork);
      const store = useWorksStore();
      await store.setFilters({ genre: 'Ficción' });
      await store.loadMore();
      store.currentWork = existingWork;

      const result = await store.updateWork('123', { genre: 'Drama' });

      expect(result).toEqual(updatedWork);
      expect(get).toHaveBeenNthCalledWith(3, expect.objectContaining({ genre: 'Ficción', page: 1 }));
      expect(get).toHaveBeenNthCalledWith(4, expect.objectContaining({ genre: 'Ficción', page: 2 }));
      expect(store.works.map(({ id }) => id)).toEqual(['A', 'B', 'C']);
      expect(store.pagination.page).toBe(2);
      expect(store.currentWork).toEqual(updatedWork);
      expect(store.saving).toBe(false);
      expect(store.saveError).toBeNull();
    });

    it('con error conserva saving=false y saveError', async () => {
      vi.spyOn(workService, 'updateWork').mockRejectedValue({
        response: { data: { message: 'Error al actualizar.' } },
      });
      const store = useWorksStore();

      const result = await store.updateWork('123', { title: 'Obra Fallida' });

      expect(result).toBeNull();
      expect(store.saving).toBe(false);
      expect(store.saveError).toBe('Error al actualizar.');
    });
  });

  describe('deleteWork', () => {
    it('bloquea duplicados, descarta respuestas antiguas y reajusta la última página con los filtros activos', async () => {
      const previousList = Promise.withResolvers<WorksResponse>();
      const previousDetail = Promise.withResolvers<Work>();
      const removal = Promise.withResolvers<{ message: string }>();
      const remaining = response(['A'], 1, 1);
      remaining.pagination.total = 1;
      const get = vi
        .spyOn(workService, 'getWorks')
        .mockResolvedValueOnce(response(['A'], 1, 2))
        .mockResolvedValueOnce(response(['B'], 2, 2))
        .mockReturnValueOnce(previousList.promise)
        .mockResolvedValueOnce(remaining);
      vi.spyOn(workService, 'getWorkById').mockReturnValue(previousDetail.promise);
      const remove = vi.spyOn(workService, 'deleteWork').mockReturnValue(removal.promise);
      const store = useWorksStore();
      await store.setFilters({ genre: 'Ficción' });
      await store.loadMore();
      const list = store.refresh();
      const detail = store.fetchWorkById('B');

      const deleting = store.deleteWork('B');
      expect(store.deleting).toBe(true);
      await expect(store.deleteWork('B')).resolves.toEqual({ status: 'busy' });
      removal.resolve({ message: 'Eliminada' });
      await expect(deleting).resolves.toEqual({ status: 'deleted' });
      previousList.resolve(response(['B'], 1, 2));
      previousDetail.resolve(work('B'));
      await Promise.all([list, detail]);

      expect(remove).toHaveBeenCalledExactlyOnceWith('B');
      expect(get).toHaveBeenLastCalledWith(expect.objectContaining({ genre: 'Ficción', page: 1 }));
      expect(store.works.map(({ id }) => id)).toEqual(['A']);
      expect(store.pagination).toEqual({ total: 1, page: 1, limit: 6, totalPages: 1 });
      expect(store.hasMore).toBe(false);
      expect(store.currentWork).toBeNull();
      expect(store.errorDetail).toBe('Obra no encontrada');
      expect(store.deleting).toBe(false);
    });

    it('si el servidor devuelve 404, invalida la ficha y reintenta solo la sincronización si falla', async () => {
      const remove = vi.spyOn(workService, 'deleteWork').mockRejectedValue({ response: { status: 404 } });
      const get = vi
        .spyOn(workService, 'getWorks')
        .mockResolvedValueOnce(response(['A', 'B'], 1, 1))
        .mockRejectedValueOnce(new Error('Sin conexión'))
        .mockResolvedValueOnce(response(['A'], 1, 1));
      const store = useWorksStore();
      await store.setFilters({ title: 'Filtro' });
      store.currentWork = work('B');

      await expect(store.deleteWork('B')).resolves.toEqual({ status: 'missing' });
      expect(store.works.map(({ id }) => id)).toEqual(['A']);
      expect(store.currentWork).toBeNull();
      expect(store.errorMessage).toContain('No se pudo cargar el catálogo');
      await store.retry();
      expect(store.errorMessage).toBeNull();
      expect(remove).toHaveBeenCalledTimes(1);
      expect(get).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Filtro' }));
    });

    it.each([
      { error: { response: { status: 401 } }, status: 'unauthorized' },
      { error: new Error('Sin conexión'), status: 'failed' },
    ])('conserva el catálogo y el detalle si la operación devuelve $status', async ({ error, status }) => {
      vi.spyOn(workService, 'deleteWork').mockRejectedValue(error);
      const get = vi.spyOn(workService, 'getWorks').mockResolvedValue(response(['A'], 1, 1));
      const store = useWorksStore();
      await store.setFilters({});
      store.currentWork = work('A');

      await expect(store.deleteWork('A')).resolves.toMatchObject({ status });
      expect(store.works.map(({ id }) => id)).toEqual(['A']);
      expect(store.currentWork).toEqual(work('A'));
      expect(store.deleting).toBe(false);
      expect(get).toHaveBeenCalledTimes(1);
    });
  });
});
