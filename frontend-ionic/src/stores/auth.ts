import axios from 'axios';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { AUTH_TOKEN_KEY, AUTH_USER_KEY, setUnauthorizedHandler } from '@/services/api';
import authService from '@/services/authService';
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

  const isAuthenticated = computed(() => Boolean(token.value));

  function clearSessionState(): void {
    token.value = null;
    user.value = null;
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  }

  function logout(): void {
    clearSessionState();
    errorMessage.value = null;
  }

  setUnauthorizedHandler(() => {
    logout();
  });

  async function fetchCurrentUser(): Promise<User | null> {
    if (!token.value) {
      return null;
    }

    try {
      const data = await authService.getProfile();
      user.value = data.user;
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user));
      return data.user;
    } catch (error: unknown) {
      logout();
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
        // La sesión inválida o caducada ya se limpió en fetchCurrentUser.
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
    isAuthenticated,
    initializeAuth,
    login,
    logout,
    fetchCurrentUser,
    clearError,
  };
});
