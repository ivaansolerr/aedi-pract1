import { IonicVue } from '@ionic/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { healthService } from '@/services/healthService';
import HomePage from '@/views/HomePage.vue';

describe('HomePage.vue', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renderiza la portada de Debates de Ficción y muestra el backend conectado', async () => {
    vi.spyOn(healthService, 'checkHealth').mockResolvedValue({
      available: true,
      status: 'ok',
      checkedAt: '2026-12-17T09:00:00.000Z',
    });

    const wrapper = mount(HomePage, {
      global: {
        plugins: [IonicVue],
      },
    });

    await flushPromises();

    expect(wrapper.text()).toContain('Debates de Ficción');
    expect(wrapper.text()).toContain('Explorar obras');
    expect(wrapper.text()).toContain('Mi cuenta');
    expect(wrapper.text()).toContain('Backend conectado');
  });

  it('muestra estado desconectado cuando falla el backend y permite reintentar', async () => {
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

    const wrapper = mount(HomePage, {
      global: {
        plugins: [IonicVue],
      },
    });

    await flushPromises();

    expect(wrapper.text()).toContain('Backend desconectado');
    expect(wrapper.text()).toContain('Network Error');

    await wrapper.find('[data-testid="retry-health-button"]').trigger('click');
    await flushPromises();

    expect(checkSpy).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('Backend conectado');
  });
});
