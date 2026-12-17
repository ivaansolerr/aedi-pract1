import { AxiosHeaders } from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it } from 'vitest';

import api, {
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  DEFAULT_API_BASE_URL,
  attachAuthToken,
  handleResponseError,
} from '@/services/api';

function createRequestConfig(url = '/works'): InternalAxiosRequestConfig {
  return {
    url,
    headers: new AxiosHeaders(),
  };
}

describe('api client e interceptores', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('configura baseURL y cabecera Content-Type application/json por defecto', () => {
    expect(api.defaults.baseURL).toBe(import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL);
    expect(api.defaults.headers['Content-Type']).toBe('application/json');
  });

  it('inyecta Authorization: Bearer cuando existe auth_token en localStorage', () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'token-demo-123');

    const config = attachAuthToken(createRequestConfig('/works'));

    expect(config.headers.Authorization).toBe('Bearer token-demo-123');
  });

  it('no añade Authorization cuando no existe token en localStorage', () => {
    const config = attachAuthToken(createRequestConfig('/works'));

    expect(config.headers.Authorization).toBeUndefined();
  });

  it('limpia auth_token y auth_user ante un error 401 fuera de /auth/login', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'token-caducado');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana' }));

    const error = {
      config: createRequestConfig('/works'),
      response: { status: 401 },
    } as AxiosError;

    await expect(handleResponseError(error)).rejects.toBe(error);
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(AUTH_USER_KEY)).toBeNull();
  });

  it('mantiene localStorage intacto ante un error 401 en /auth/login', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'token-previo');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana' }));

    const error = {
      config: createRequestConfig('/auth/login'),
      response: { status: 401 },
    } as AxiosError;

    await expect(handleResponseError(error)).rejects.toBe(error);
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBe('token-previo');
    expect(localStorage.getItem(AUTH_USER_KEY)).not.toBeNull();
  });
});
