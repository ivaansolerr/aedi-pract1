import { afterEach, describe, expect, it, vi } from 'vitest';

import api from '@/services/api';
import { workService } from '@/services/workService';

describe('workService', () => {
  afterEach(() => vi.restoreAllMocks());

  it('envía DELETE y devuelve el mensaje de confirmación', async () => {
    const data = { message: 'Obra eliminada correctamente.' };
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data });
    await expect(workService.deleteWork('123')).resolves.toEqual(data);
    expect(remove).toHaveBeenCalledWith('/works/123');
  });

  it.each([{ response: { status: 404 } }, { response: { status: 401 } }, new Error('Sin conexión')])(
    'propaga el error de eliminación %j',
    async (error) => {
      vi.spyOn(api, 'delete').mockRejectedValue(error);
      await expect(workService.deleteWork('123')).rejects.toBe(error);
    },
  );

  it('envía los seis parámetros de catálogo y devuelve los datos paginados', async () => {
    const data = { works: [], pagination: { total: 0, page: 2, limit: 6, totalPages: 0 } };
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data });
    const query = { title: 'Dune', type: 'book', genre: 'Ciencia ficción', release_year: '1965', page: 2, limit: 6 };

    await expect(workService.getWorks(query)).resolves.toEqual(data);
    expect(get).toHaveBeenCalledWith('/works', { params: query });
  });

  it('omite los criterios vacíos sin quitar los parámetros de paginación', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: {} });

    await workService.getWorks({ title: '', genre: undefined, page: 1, limit: 6 });
    expect(get).toHaveBeenCalledWith('/works', { params: { page: 1, limit: 6 } });
  });

  describe('getWorkById', () => {
    it('con id válido envía GET /works/:id y retorna Work', async () => {
      const work = {
        id: '123',
        title: 'Dune',
        type: 'book',
        genre: 'Ciencia ficción',
        release_year: 1965,
        duration: '412 páginas',
        synopsis: 'Una novela de ciencia ficción...',
      };
      const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { work } });

      await expect(workService.getWorkById('123')).resolves.toEqual(work);
      expect(get).toHaveBeenCalledWith('/works/123');
    });

    it('con id inexistente (404) lanza error con status 404', async () => {
      const error = { response: { status: 404 } };
      vi.spyOn(api, 'get').mockRejectedValue(error);

      await expect(workService.getWorkById('999')).rejects.toEqual(error);
    });

    it('con error de red lanza error de red', async () => {
      const error = new Error('Network Error');
      vi.spyOn(api, 'get').mockRejectedValue(error);

      await expect(workService.getWorkById('123')).rejects.toThrow('Network Error');
    });
  });

  describe('createWork', () => {
    it('con datos válidos envía POST /works y retorna Work', async () => {
      const newWork = {
        id: 'new-123',
        title: 'Dune',
        type: 'book',
        genre: 'Ciencia ficción',
        release_year: 1965,
        duration: '412 páginas',
        synopsis: 'Una novela de ciencia ficción...',
      };
      const post = vi
        .spyOn(api, 'post')
        .mockResolvedValue({ data: { message: 'Obra creada correctamente.', work: newWork } });
      const input = {
        title: 'Dune',
        type: 'book',
        genre: 'Ciencia ficción',
        release_year: 1965,
        duration: '412 páginas',
        synopsis: 'Una novela de ciencia ficción...',
      };

      await expect(workService.createWork(input)).resolves.toEqual(newWork);
      expect(post).toHaveBeenCalledWith('/works', input);
    });

    it('con 401 lanza error con status 401', async () => {
      const error = { response: { status: 401 } };
      vi.spyOn(api, 'post').mockRejectedValue(error);
      const input = {
        title: 'Dune',
        type: 'book',
        genre: 'Ciencia ficción',
        release_year: 1965,
        duration: '412 páginas',
        synopsis: 'Una novela de ciencia ficción...',
      };

      await expect(workService.createWork(input)).rejects.toEqual(error);
    });

    it('con 400 validación lanza error con mensajes', async () => {
      const error = { response: { status: 400, data: { message: 'El título es obligatorio.' } } };
      vi.spyOn(api, 'post').mockRejectedValue(error);
      const input = {
        title: '',
        type: 'book',
        genre: 'Ciencia ficción',
        release_year: 1965,
        duration: '412 páginas',
        synopsis: 'Una novela de ciencia ficción...',
      };

      await expect(workService.createWork(input)).rejects.toEqual(error);
    });

    it('con error de red lanza error de red', async () => {
      const error = new Error('Network Error');
      vi.spyOn(api, 'post').mockRejectedValue(error);
      const input = {
        title: 'Dune',
        type: 'book',
        genre: 'Ciencia ficción',
        release_year: 1965,
        duration: '412 páginas',
        synopsis: 'Una novela de ciencia ficción...',
      };

      await expect(workService.createWork(input)).rejects.toThrow('Network Error');
    });
  });

  describe('updateWork', () => {
    it('con datos válidos envía PUT /works/:id y retorna Work', async () => {
      const updatedWork = {
        id: '123',
        title: 'Dune Actualizada',
        type: 'book',
        genre: 'Ciencia ficción',
        release_year: 1965,
        duration: '412 páginas',
        synopsis: 'Sinopsis actualizada.',
      };
      const put = vi
        .spyOn(api, 'put')
        .mockResolvedValue({ data: { message: 'Obra actualizada correctamente.', work: updatedWork } });
      const input = { title: 'Dune Actualizada', genre: 'Ciencia ficción', synopsis: 'Sinopsis actualizada.' };

      await expect(workService.updateWork('123', input)).resolves.toEqual(updatedWork);
      expect(put).toHaveBeenCalledWith('/works/123', input);
    });

    it('con 404 lanza error con status 404', async () => {
      const error = { response: { status: 404 } };
      vi.spyOn(api, 'put').mockRejectedValue(error);
      const input = { title: 'Dune Actualizada' };

      await expect(workService.updateWork('999', input)).rejects.toEqual(error);
    });

    it('con 401 lanza error con status 401', async () => {
      const error = { response: { status: 401 } };
      vi.spyOn(api, 'put').mockRejectedValue(error);
      const input = { title: 'Dune Actualizada' };

      await expect(workService.updateWork('123', input)).rejects.toEqual(error);
    });

    it('con error de red lanza error de red', async () => {
      const error = new Error('Network Error');
      vi.spyOn(api, 'put').mockRejectedValue(error);
      const input = { title: 'Dune Actualizada' };

      await expect(workService.updateWork('123', input)).rejects.toThrow('Network Error');
    });
  });
});
