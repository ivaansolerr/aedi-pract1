import { AxiosHeaders } from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AUTH_TOKEN_KEY, AUTH_USER_KEY, handleResponseError } from '@/services/api';
import authService from '@/services/authService';
import { useAuthStore } from '@/stores/auth';
import type { LoginResponse } from '@/types/models';

describe('useAuthStore', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    setActivePinia(createPinia());
  });

  it('inicia sin sesión cuando localStorage está vacío', () => {
    const authStore = useAuthStore();

    expect(authStore.token).toBeNull();
    expect(authStore.user).toBeNull();
    expect(authStore.isAuthenticated).toBe(false);
    expect(authStore.isLoading).toBe(false);
  });

  it('initializeAuth restaura la sesión y valida el token contra GET /api/auth/me', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'token-valido');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana-antigua' }));
    vi.spyOn(authService, 'getProfile').mockResolvedValue({
      user: { id: 'u1', username: 'ana', email: 'ana@test.com' },
    });

    const authStore = useAuthStore();
    await authStore.initializeAuth();

    expect(authService.getProfile).toHaveBeenCalledTimes(1);
    expect(authStore.isAuthenticated).toBe(true);
    expect(authStore.user?.username).toBe('ana');
    expect(authStore.isInitialized).toBe(true);
  });

  it('initializeAuth cierra sesión y limpia almacenamiento si GET /api/auth/me rechaza el token', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'token-caducado');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana' }));
    vi.spyOn(authService, 'getProfile').mockRejectedValue({ isAxiosError: true, response: { status: 401 } });

    const authStore = useAuthStore();
    await authStore.initializeAuth();

    expect(authStore.isAuthenticated).toBe(false);
    expect(authStore.token).toBeNull();
    expect(authStore.user).toBeNull();
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(AUTH_USER_KEY)).toBeNull();
  });

  it('conserva la sesión durante una caída de red y revalida el perfil al reconectar', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'token-valido');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana' }));
    vi.spyOn(authService, 'getProfile')
      .mockRejectedValueOnce(new Error('Sin conexión'))
      .mockResolvedValueOnce({ user: { id: 'u1', username: 'ana-nueva' } });

    const authStore = useAuthStore();
    await authStore.initializeAuth();
    expect(authStore.isInitialized).toBe(true);
    expect(authStore.sessionPending).toBe(true);
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBe('token-valido');
    expect(authStore.user?.username).toBe('ana');
    await authStore.fetchCurrentUser();
    expect(authStore.sessionPending).toBe(false);
    expect(authStore.user?.username).toBe('ana-nueva');
  });

  it('login exitoso guarda token y usuario en el store y localStorage', async () => {
    vi.spyOn(authService, 'login').mockResolvedValue({
      token: 'jwt-nuevo',
      user: { id: 'u1', username: 'ana', email: 'ana@test.com' },
    });

    const authStore = useAuthStore();
    await authStore.login({ email: 'ana@test.com', password: '12345678' });

    expect(authStore.isAuthenticated).toBe(true);
    expect(authStore.token).toBe('jwt-nuevo');
    expect(authStore.user?.username).toBe('ana');
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBe('jwt-nuevo');
    expect(localStorage.getItem(AUTH_USER_KEY)).toContain('ana@test.com');
    expect(authStore.isLoading).toBe(false);
  });

  it('login fallido mantiene sesión inactiva y expone errorMessage comprensible', async () => {
    vi.spyOn(authService, 'login').mockRejectedValue(new Error('Credenciales incorrectas.'));

    const authStore = useAuthStore();

    await expect(authStore.login({ email: 'ana@test.com', password: 'mal' })).rejects.toThrow(
      'Credenciales incorrectas.',
    );

    expect(authStore.isAuthenticated).toBe(false);
    expect(authStore.errorMessage).toBe('Credenciales incorrectas.');
    expect(authStore.isLoading).toBe(false);
  });

  it('evita múltiples envíos simultáneos mientras login está en curso', async () => {
    let resolveLogin!: (value: LoginResponse) => void;
    const pendingPromise = new Promise<LoginResponse>((resolve) => {
      resolveLogin = resolve;
    });
    const loginSpy = vi.spyOn(authService, 'login').mockReturnValue(pendingPromise);

    const authStore = useAuthStore();
    const firstCall = authStore.login({ email: 'ana@test.com', password: '12345678' });
    const secondCall = authStore.login({ email: 'ana@test.com', password: '12345678' });

    expect(loginSpy).toHaveBeenCalledTimes(1);
    await expect(secondCall).resolves.toBeNull();

    resolveLogin({
      token: 'jwt-ok',
      user: { id: 'u1', username: 'ana', email: 'ana@test.com' },
    });
    await firstCall;
  });

  it('logout e interceptor 401 sincronizan la limpieza reactiva del estado y localStorage', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-activo');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana' }));

    const authStore = useAuthStore();
    expect(authStore.isAuthenticated).toBe(true);

    const error = {
      config: { url: '/works', headers: new AxiosHeaders() } as InternalAxiosRequestConfig,
      response: { status: 401 },
    } as AxiosError;

    await expect(handleResponseError(error)).rejects.toBe(error);
    expect(authStore.isAuthenticated).toBe(false);
    expect(authStore.token).toBeNull();
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });
});
