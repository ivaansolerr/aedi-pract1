import { afterEach, expect, it, vi } from 'vitest';

import api from '@/services/api';
import { debateService } from '@/services/debateService';

afterEach(() => vi.restoreAllMocks());

it('solicita debates generales y por obra, con los parámetros de paginación', async () => {
  const data = { debates: [], pagination: { total: 0, page: 1, limit: 6, totalPages: 0 } };
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data });
  await expect(debateService.getDebates({ page: 1, limit: 6 })).resolves.toEqual(data);
  await debateService.getDebates({ page: 2, limit: 6, work_id: 'obra' });
  expect(get).toHaveBeenNthCalledWith(1, '/debates', { params: { page: 1, limit: 6 } });
  expect(get).toHaveBeenNthCalledWith(2, '/debates', { params: { page: 2, limit: 6, work_id: 'obra' } });
});

it('carga, crea y elimina con el contrato de Express', async () => {
  const debate = { id: 'debate', title: 'Un debate', description: 'Una descripción.' };
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { debate } });
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { debate } });
  const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: { message: 'Eliminado' } });
  await expect(debateService.getDebateById('debate')).resolves.toEqual(debate);
  const input = { title: debate.title, description: debate.description };
  await expect(debateService.createDebateForWork('obra', input)).resolves.toEqual(debate);
  await expect(debateService.deleteDebate('debate')).resolves.toEqual({ message: 'Eliminado' });
  expect(get).toHaveBeenCalledWith('/debates/debate');
  expect(post).toHaveBeenCalledWith('/works/obra/debates', input);
  expect(remove).toHaveBeenCalledWith('/debates/debate');

  const forbidden = { response: { status: 403 } };
  remove.mockRejectedValueOnce(forbidden);
  await expect(debateService.deleteDebate('debate')).rejects.toBe(forbidden);
});
