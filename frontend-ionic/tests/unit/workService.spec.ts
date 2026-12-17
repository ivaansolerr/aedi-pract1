import { afterEach, describe, expect, it, vi } from 'vitest';

import api from '@/services/api';
import { workService } from '@/services/workService';

describe('workService', () => {
  afterEach(() => vi.restoreAllMocks());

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
});
