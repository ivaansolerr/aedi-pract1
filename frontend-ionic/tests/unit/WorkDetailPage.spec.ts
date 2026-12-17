import { IonicVue } from '@ionic/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import router from '@/router';
import { workService } from '@/services/workService';
import type { Work } from '@/types/models';
import WorkDetailPage from '@/views/WorkDetailPage.vue';

function work(id: string): Work {
  return {
    id,
    title: id,
    type: 'book',
    genre: 'Ficción',
    release_year: 1965,
    duration: '412 páginas',
    synopsis: 'Una novela de ciencia ficción épica...',
    created_at: '2024-01-15T10:00:00Z',
  };
}

describe('WorkDetailPage', () => {
  let pinia: ReturnType<typeof createPinia>;

  beforeEach(() => {
    vi.restoreAllMocks();
    pinia = createPinia();
    setActivePinia(pinia);
  });
  afterEach(() => vi.restoreAllMocks());

  function mountWorkDetail() {
    return mount(WorkDetailPage, { global: { plugins: [pinia, IonicVue, router] } });
  }

  it('renderiza título, tipo, género, año, duración, sinopsis completa', async () => {
    vi.spyOn(workService, 'getWorkById').mockResolvedValue(work('Dune'));
    const wrapper = mountWorkDetail();
    await router.push('/tabs/works/123');
    await router.isReady();
    await flushPromises();
    const store = wrapper.vm.store;
    await store.fetchWorkById('123');
    await flushPromises();
    await wrapper.vm.$nextTick();
    wrapper.vm.$forceUpdate();

    expect(wrapper.text()).toContain('Dune');
    expect(wrapper.text()).toContain('Libro');
    expect(wrapper.text()).toContain('Ficción');
    expect(wrapper.text()).toContain('1965');
    expect(wrapper.text()).toContain('412 páginas');
    expect(wrapper.text()).toContain('Una novela de ciencia ficción épica...');
  });

  it('estado de carga muestra IonSpinner centrado', async () => {
    const pending = Promise.withResolvers<Work>();
    vi.spyOn(workService, 'getWorkById').mockReturnValue(pending.promise);
    const wrapper = mountWorkDetail();
    await router.push('/tabs/works/123');
    await router.isReady();
    await flushPromises();
    const store = wrapper.vm.store;
    const fetchPromise = store.fetchWorkById('123');
    await flushPromises();
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent({ name: 'IonSpinner' }).exists()).toBe(true);
    pending.resolve(work('Dune'));
    await fetchPromise;
    await flushPromises();
    await wrapper.vm.$nextTick();
    wrapper.vm.$forceUpdate();
    expect(wrapper.findComponent({ name: 'IonSpinner' }).exists()).toBe(false);
  });

  it('estado 404 muestra icono, texto y botón "Volver al catálogo"', async () => {
    vi.spyOn(workService, 'getWorkById').mockRejectedValue({ response: { status: 404 } });
    const wrapper = mountWorkDetail();
    await router.push('/tabs/works/999');
    await router.isReady();
    await flushPromises();

    // Use the component's store reference directly
    const store = wrapper.vm.store;
    await store.fetchWorkById('999');
    await flushPromises();
    await wrapper.vm.$nextTick();
    wrapper.vm.$forceUpdate();

    expect(wrapper.text()).toContain('Obra no encontrada');
    expect(wrapper.find('ion-icon').exists()).toBe(true);
    const btn = wrapper.find('ion-button');
    expect(btn.exists()).toBe(true);
    expect(btn.text()).toContain('Volver al catálogo');
  });

  it('estado error de red muestra icono, texto y botón "Reintentar"', async () => {
    vi.spyOn(workService, 'getWorkById').mockRejectedValue(new Error('Network Error'));
    const wrapper = mountWorkDetail();
    await router.push('/tabs/works/123');
    await router.isReady();
    await flushPromises();
    const store = wrapper.vm.store;
    await store.fetchWorkById('123');
    await flushPromises();
    await wrapper.vm.$nextTick();
    wrapper.vm.$forceUpdate();

    expect(wrapper.text()).toContain('No se pudo cargar la obra');
    expect(wrapper.find('ion-icon').exists()).toBe(true);
    const btn = wrapper.find('ion-button');
    expect(btn.exists()).toBe(true);
    expect(btn.text()).toContain('Reintentar');
  });

  it('IonBackButton en toolbar navega a /tabs/works', async () => {
    vi.spyOn(workService, 'getWorkById').mockResolvedValue(work('Dune'));
    const wrapper = mountWorkDetail();
    await router.push('/tabs/works/123');
    await router.isReady();
    await flushPromises();
    const store = wrapper.vm.store;
    await store.fetchWorkById('123');
    await flushPromises();
    await wrapper.vm.$nextTick();
    wrapper.vm.$forceUpdate();

    // ion-back-button is inside ion-buttons (custom element), so it's a custom element, not a Vue component
    const backButton = wrapper.find('ion-back-button');
    expect(backButton.exists()).toBe(true);
    expect(backButton.attributes('default-href')).toBe('/tabs/works');
  });
});
