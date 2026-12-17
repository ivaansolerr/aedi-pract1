import { IonicVue } from '@ionic/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import router from '@/router';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import AccountPage from '@/views/AccountPage.vue';

describe('AccountPage.vue', () => {
  beforeEach(async () => {
    localStorage.clear();
    vi.restoreAllMocks();
    setActivePinia(createPinia());
    await router.push('/tabs/account');
    await router.isReady();
  });

  it('muestra interfaz de visitante con acceso a iniciar sesión cuando no hay sesión', () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    const wrapper = mount(AccountPage, {
      global: {
        plugins: [pinia, IonicVue, router],
      },
    });

    expect(wrapper.find('[data-testid="account-visitor-card"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="go-to-login-button"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="logout-button"]').exists()).toBe(false);
  });

  it('muestra nombre de usuario y botón de cerrar sesión cuando el usuario está autenticado', () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-123');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana', email: 'ana@test.com' }));

    const pinia = createPinia();
    setActivePinia(pinia);

    const wrapper = mount(AccountPage, {
      global: {
        plugins: [pinia, IonicVue, router],
      },
    });

    expect(wrapper.find('[data-testid="account-authenticated-card"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('ana');
    expect(wrapper.text()).toContain('ana@test.com');
    expect(wrapper.find('[data-testid="logout-button"]').exists()).toBe(true);
  });

  it('cierra la sesión desde Cuenta, limpia credenciales y vuelve al estado de visitante', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-123');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana', email: 'ana@test.com' }));

    const pinia = createPinia();
    setActivePinia(pinia);
    const authStore = useAuthStore();
    const replaceSpy = vi.spyOn(router, 'replace');

    const wrapper = mount(AccountPage, {
      global: {
        plugins: [pinia, IonicVue, router],
      },
    });

    await wrapper.find('[data-testid="logout-button"]').trigger('click');
    await flushPromises();

    expect(authStore.isAuthenticated).toBe(false);
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
    expect(replaceSpy).toHaveBeenCalledWith('/tabs/account');
    expect(wrapper.find('[data-testid="account-visitor-card"]').exists()).toBe(true);
  });
});
