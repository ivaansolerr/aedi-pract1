import { IonTabButton, IonicVue } from '@ionic/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from '@/App.vue';
import router from '@/router';
import { healthService } from '@/services/healthService';

// Exercise the Vue outlet without running Stencil's DOM transitions in jsdom.
customElements.define(
  'ion-router-outlet',
  class extends HTMLElement {
    async commit() {
      return true;
    }
  },
);

describe('TabsLayout.vue y router', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    setActivePinia(createPinia());
    vi.spyOn(healthService, 'checkHealth').mockResolvedValue({
      available: true,
      status: 'ok',
      checkedAt: '2026-12-17T09:00:00.000Z',
    });
  });

  it('renderiza la barra de pestañas móviles con Inicio, Obras, Debates y Cuenta', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    await router.push('/tabs/home');
    await router.isReady();

    const wrapper = mount(App, {
      global: {
        plugins: [pinia, IonicVue, router],
      },
    });

    await flushPromises();

    const tabButtons = wrapper.findAllComponents(IonTabButton);
    expect(tabButtons).toHaveLength(4);
    expect(wrapper.text()).toContain('Inicio');
    expect(wrapper.text()).toContain('Obras');
    expect(wrapper.text()).toContain('Cuenta');
    expect(tabButtons[0].props('href')).toBe('/tabs/home');
    expect(tabButtons[1].props('href')).toBe('/tabs/works');
    expect(tabButtons[2].props('href')).toBe('/tabs/debates');
    expect(tabButtons[3].props('href')).toBe('/tabs/account');
    wrapper.unmount();
  });

  it('resuelve redirecciones y rutas hijas bajo /tabs', async () => {
    await router.push('/');
    await router.isReady();
    expect(router.currentRoute.value.fullPath).toBe('/tabs/home');

    await router.push('/tabs/works');
    expect(router.currentRoute.value.name).toBe('Works');

    await router.push('/tabs/account');
    expect(router.currentRoute.value.name).toBe('Account');

    await router.push('/ruta-inexistente');
    expect(router.currentRoute.value.fullPath).toBe('/tabs/home');
  });
});
