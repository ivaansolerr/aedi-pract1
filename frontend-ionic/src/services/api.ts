import axios from 'axios';
import type { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

export const AUTH_TOKEN_KEY = 'auth_token';
export const AUTH_USER_KEY = 'auth_user';
export const DEFAULT_API_BASE_URL = 'http://localhost:4000/api';

export type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export function getApiBaseUrl(): string {
  return import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL;
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function attachAuthToken(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}

export function handleResponseError(error: AxiosError): Promise<never> {
  if (error.response?.status === 401) {
    const hadToken = Boolean(localStorage.getItem(AUTH_TOKEN_KEY));
    const requestUrl = error.config?.url ?? '';
    if (hadToken && !requestUrl.includes('/auth/login')) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      unauthorizedHandler?.();
    }
  }
  return Promise.reject(error);
}

api.interceptors.request.use(attachAuthToken);
api.interceptors.response.use((response: AxiosResponse) => response, handleResponseError);

export default api;
