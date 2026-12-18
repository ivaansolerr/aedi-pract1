import axios from 'axios';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { AUTH_TOKEN_KEY, AUTH_USER_KEY, setUnauthorizedHandler } from '@/services/api';
import authService from '@/services/authService';
import { deactivatePush } from '@/services/pushService';
import type { ApiErrorResponse, LoginCredentials, LoginResponse, User } from '@/types/models';

function parseStoredUser(rawUser: string | null): User | null {
  if (!rawUser) {
    return null;
  }
  try {
    return JSON.parse(rawUser) as User;
  } catch {
    return null;
  }
}

function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.message || error.message || 'No se pudo conectar con el servidor.';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Error al iniciar sesión.';
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem(AUTH_TOKEN_KEY) || null);
  const user = ref<User | null>(parseStoredUser(localStorage.getItem(AUTH_USER_KEY)));
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);
  const isInitialized = ref(false);
  const sessionPending = ref(false);

  const isAuthenticated = computed(() => Boolean(token.value));

  function clearSessionState(): void {
    token.value = null;
    user.value = null;
    sessionPending.value = false;
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  }

  function logout(): void {
    const previousToken = token.value;
    clearSessionState();
    if (previousToken) void deactivatePush(previousToken).catch(() => undefined);
    errorMessage.value = null;
  }

  setUnauthorizedHandler(() => {
    logout();
  });

  async function fetchCurrentUser(): Promise<User | null> {
    const storedToken = token.value;
    if (!storedToken) return null;

    try {
      const data = await authService.getProfile();
      if (token.value !== storedToken) return null;
      user.value = data.user;
      sessionPending.value = false;
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user));
      return data.user;
    } catch (error: unknown) {
      if (token.value === storedToken) {
        if (axios.isAxiosError(error) && error.response?.status === 401) logout();
        else sessionPending.value = true;
      }
      throw error;
    }
  }

  async function initializeAuth(): Promise<void> {
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
    const storedUser = localStorage.getItem(AUTH_USER_KEY);

    if (storedToken) {
      token.value = storedToken;
      user.value = parseStoredUser(storedUser);
      try {
        await fetchCurrentUser();
      } catch {
        // El interceptor limpia una sesión rechazada. Un fallo transitorio permite revalidar más tarde.
      }
    } else {
      clearSessionState();
    }

    isInitialized.value = true;
  }

  async function login(credentials: LoginCredentials): Promise<LoginResponse | null> {
    if (isLoading.value) {
      return null;
    }

    isLoading.value = true;
    errorMessage.value = null;

    try {
      const data = await authService.login(credentials);
      token.value = data.token;
      user.value = data.user;
      sessionPending.value = false;
      localStorage.setItem(AUTH_TOKEN_KEY, data.token);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user));
      return data;
    } catch (error: unknown) {
      errorMessage.value = extractErrorMessage(error);
      throw error;
    } finally {
      isLoading.value = false;
    }
  }

  function clearError(): void {
    errorMessage.value = null;
  }

  return {
    token,
    user,
    isLoading,
    errorMessage,
    isInitialized,
    sessionPending,
    isAuthenticated,
    initializeAuth,
    login,
    logout,
    fetchCurrentUser,
    clearError,
  };
});
