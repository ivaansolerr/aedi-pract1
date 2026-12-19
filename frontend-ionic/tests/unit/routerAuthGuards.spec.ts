import { IonicVue } from '@ionic/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import router from '@/router';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import PrivateSessionPage from '@/views/PrivateSessionPage.vue';

describe('Guardias de navegación y protección de rutas privadas', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    setActivePinia(createPinia());
  });

  it('permite a los visitantes acceder a Inicio y Obras sin autenticación', async () => {
    await router.push('/tabs/home');
    await router.isReady();
    expect(router.currentRoute.value.fullPath).toBe('/tabs/home');

    await router.push('/tabs/works');
    expect(router.currentRoute.value.fullPath).toBe('/tabs/works');
  });

  it('redirige a /login cuando un visitante intenta acceder a una ruta privada', async () => {
    await router.push('/tabs/account/session');
    await router.isReady();

    expect(router.currentRoute.value.path).toBe('/login');
    expect(router.currentRoute.value.query.redirect).toBe('/tabs/account/session');
  });

  it('permite leer los debates y requiere sesión para crearlos desde una obra', async () => {
    await router.push('/tabs/debates?work_id=obra');
    expect(router.currentRoute.value.name).toBe('Debates');
    await router.push('/tabs/debates/debate');
    expect(router.currentRoute.value.name).toBe('DebateDetail');
    await router.push('/tabs/debates/new?work_id=obra');
    expect(router.currentRoute.value.name).toBe('Login');
    expect(router.currentRoute.value.query.redirect).toBe('/tabs/debates/new?work_id=obra');
  });

  it('impide a un usuario autenticado volver a /login redirigiendo a Cuenta', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-activo');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana' }));
    setActivePinia(createPinia());

    await router.push('/');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/tabs/home');
    await router.push('/login');

    expect(router.currentRoute.value.path).toBe('/tabs/account');
  });

  it('bloquea acceso a contenido privado y redirige si se cierra sesión o se intenta volver atrás', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-activo');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana', email: 'ana@test.com' }));

    const pinia = createPinia();
    setActivePinia(pinia);
    const authStore = useAuthStore();

    await router.push('/tabs/account/session');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/tabs/account/session');

    const wrapper = mount(PrivateSessionPage, {
      global: {
        plugins: [pinia, IonicVue, router],
      },
    });
    expect(wrapper.find('[data-testid="private-session-card"]').exists()).toBe(true);

    await wrapper.find('[data-testid="private-logout-button"]').trigger('click');
    await flushPromises();

    expect(authStore.isAuthenticated).toBe(false);
    expect(router.currentRoute.value.path).toBe('/tabs/account');

    // Simular intento de navegación hacia atrás a la ruta privada tras cerrar sesión
    await router.push('/tabs/account/session');
    await flushPromises();

    expect(router.currentRoute.value.path).toBe('/login');
    expect(router.currentRoute.value.query.redirect).toBe('/tabs/account/session');
  });
});
