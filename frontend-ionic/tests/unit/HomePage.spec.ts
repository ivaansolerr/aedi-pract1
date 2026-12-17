import { IonicVue } from '@ionic/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '@/services/api';
import { healthService } from '@/services/healthService';
import HomePage from '@/views/HomePage.vue';

describe('HomePage.vue', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    setActivePinia(createPinia());
  });

  it('renderiza la portada de Debates de Ficción y muestra el backend conectado', async () => {
    vi.spyOn(healthService, 'checkHealth').mockResolvedValue({
      available: true,
      status: 'ok',
      checkedAt: '2026-12-17T09:00:00.000Z',
    });

    const pinia = createPinia();
    setActivePinia(pinia);

    const wrapper = mount(HomePage, {
      global: {
        plugins: [pinia, IonicVue],
      },
    });

    await flushPromises();

    expect(wrapper.text()).toContain('Debates de Ficción');
    expect(wrapper.text()).toContain('Explorar obras');
    expect(wrapper.text()).toContain('Navegando como visitante.');
    expect(wrapper.text()).toContain('Backend conectado');
  });

  it('muestra estado desconectado cuando falla el backend, permite reintentar y refleja sesión activa', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-123');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', username: 'ana' }));

    const checkSpy = vi
      .spyOn(healthService, 'checkHealth')
      .mockResolvedValueOnce({
        available: false,
        status: 'down',
        checkedAt: '2026-12-17T09:00:00.000Z',
        message: 'Network Error',
      })
      .mockResolvedValueOnce({
        available: true,
        status: 'ok',
        checkedAt: '2026-12-17T09:01:00.000Z',
      });

    const pinia = createPinia();
    setActivePinia(pinia);

    const wrapper = mount(HomePage, {
      global: {
        plugins: [pinia, IonicVue],
      },
    });

    await flushPromises();

    expect(wrapper.text()).toContain('Sesión iniciada como ana.');
    expect(wrapper.text()).toContain('Backend desconectado');
    expect(wrapper.text()).toContain('Network Error');

    await wrapper.find('[data-testid="retry-health-button"]').trigger('click');
    await flushPromises();

    expect(checkSpy).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('Backend conectado');
  });
});
