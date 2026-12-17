import { beforeEach, describe, expect, it, vi } from 'vitest';

import api from '@/services/api';
import { checkHealth, getBackendRootUrl } from '@/services/healthService';

describe('healthService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('consulta GET /health en la raíz del servidor cuando el backend está conectado', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { status: 'ok' } });

    const status = await checkHealth();

    expect(getBackendRootUrl('http://localhost:4000/api')).toBe('http://localhost:4000');
    expect(api.get).toHaveBeenCalledWith('/health', {
      baseURL: expect.stringMatching(/^http:\/\/localhost:4000$/),
    });
    expect(status.available).toBe(true);
    expect(status.status).toBe('ok');
  });

  it('devuelve estado desconectado sin lanzar excepción cuando falla la conexión', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('Network Error'));

    const status = await checkHealth();

    expect(status.available).toBe(false);
    expect(status.status).toBe('down');
    expect(status.message).toBe('Network Error');
  });
});
