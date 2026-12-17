import { beforeEach, describe, expect, it, vi } from 'vitest';

import api from '@/services/api';
import authService from '@/services/authService';

describe('authService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('login envía POST /auth/login con las credenciales y devuelve token y usuario', async () => {
    const mockResponse = {
      token: 'jwt-token-123',
      user: { id: 'u1', username: 'ana', email: 'ana@test.com' },
    };
    vi.spyOn(api, 'post').mockResolvedValue({ data: mockResponse });

    const result = await authService.login({
      email: 'ana@test.com',
      password: '12345678',
    });

    expect(api.post).toHaveBeenCalledWith('/auth/login', {
      email: 'ana@test.com',
      password: '12345678',
    });
    expect(result).toEqual(mockResponse);
  });

  it('getProfile envía GET /auth/me y devuelve el perfil del usuario autenticado', async () => {
    const mockProfile = {
      user: { id: 'u1', username: 'ana', email: 'ana@test.com' },
    };
    vi.spyOn(api, 'get').mockResolvedValue({ data: mockProfile });

    const result = await authService.getProfile();

    expect(api.get).toHaveBeenCalledWith('/auth/me');
    expect(result).toEqual(mockProfile);
  });
});
