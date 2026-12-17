import { IonicVue, IonSelect, IonInput, IonInfiniteScroll, IonInfiniteScrollContent } from '@ionic/vue';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRouter, createWebHistory } from 'vue-router';

import { workService } from '@/services/workService';
import type { WorksResponse } from '@/types/models';
import WorksPage from '@/views/WorksPage.vue';

const emptyCatalogue: WorksResponse = { works: [], pagination: { total: 0, page: 1, limit: 6, totalPages: 0 } };
const catalogue: WorksResponse = {
  works: [
    {
      id: '1',
      title: 'Dune',
      type: 'book',
      genre: 'Ciencia ficción',
      release_year: 1965,
      duration: 400,
      synopsis: 'Una historia ambientada en Arrakis.',
    },
  ],
  pagination: { total: 7, page: 1, limit: 6, totalPages: 2 },
};

function renderCatalogue() {
  const router = createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/tabs/works', name: 'Works', component: WorksPage },
      { path: '/tabs/works/:id', name: 'WorkDetail', component: { template: '<div>Detail</div>' } },
    ],
  });
  return mount(WorksPage, {
    global: {
      plugins: [createPinia(), IonicVue, router],
      components: { IonSelect, IonInput, IonInfiniteScroll, IonInfiniteScrollContent },
    },
  });
}

describe('WorksPage', () => {
  enableAutoUnmount(afterEach);
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('muestra la carga inicial, el error con reintento y los datos de las obras', async () => {
    const request = Promise.withResolvers<WorksResponse>();
    const get = vi.spyOn(workService, 'getWorks').mockReturnValueOnce(request.promise).mockResolvedValueOnce(catalogue);
    const wrapper = renderCatalogue();

    expect(wrapper.get('[role="status"]').text()).toContain('Cargando obras');
    request.reject(new Error('Sin conexión'));
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar el catálogo');
    const retry = wrapper.findAll('ion-button').find((button) => button.text() === 'Reintentar');
    await retry?.trigger('click');
    await flushPromises();

    expect(get).toHaveBeenCalledTimes(2);
    expect(wrapper.get('ion-card-title').text()).toBe('Dune');
    expect(wrapper.get('ion-card-subtitle').text()).toBe('Libro · Ciencia ficción · 1965');
    expect(wrapper.get('ion-card-content').text()).toContain('Una historia ambientada en Arrakis.');
  });

  it('aplica debounce de 300 ms, combina criterios y cancela el título pendiente al restablecer', async () => {
    vi.useFakeTimers();
    const get = vi.spyOn(workService, 'getWorks').mockResolvedValue(emptyCatalogue);
    const wrapper = renderCatalogue();
    const search = (value: string) =>
      wrapper.get('ion-searchbar').element.dispatchEvent(new CustomEvent('ionInput', { detail: { value } }));
    await flushPromises();
    expect(wrapper.text()).toContain('Todavía no hay obras en el catálogo.');

    search('D');
    await vi.advanceTimersByTimeAsync(150);
    search('Dune');
    await vi.advanceTimersByTimeAsync(299);
    expect(get).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Dune', page: 1 }));
    expect(wrapper.text()).toContain('No hay obras que coincidan con los filtros.');

    wrapper.getComponent(IonSelect).vm.$emit('update:modelValue', 'book');
    const inputs = wrapper.findAllComponents(IonInput);
    inputs[0].vm.$emit('update:modelValue', 'Ciencia ficción');
    inputs[1].vm.$emit('update:modelValue', '1965');
    await wrapper.get('form').trigger('submit');
    expect(get).toHaveBeenLastCalledWith({
      title: 'Dune',
      type: 'book',
      genre: 'Ciencia ficción',
      release_year: '1965',
      page: 1,
      limit: 6,
    });

    search('Pendiente');
    const reset = wrapper.findAll('ion-button').find((button) => button.text() === 'Restablecer filtros');
    await reset?.trigger('click');
    await vi.advanceTimersByTimeAsync(300);
    expect(get).toHaveBeenCalledTimes(4);
    expect(get).toHaveBeenLastCalledWith({ title: '', type: '', genre: '', release_year: '', page: 1, limit: 6 });
  });

  it('maneja refresco y scroll infinito y completa ambos eventos con éxito o error', async () => {
    const pageTwo = Promise.withResolvers<WorksResponse>();
    const get = vi
      .spyOn(workService, 'getWorks')
      .mockResolvedValueOnce(catalogue)
      .mockRejectedValueOnce(new Error('Error al ampliar'))
      .mockResolvedValueOnce(catalogue)
      .mockReturnValueOnce(pageTwo.promise)
      .mockRejectedValueOnce(new Error('Error al refrescar'));
    const wrapper = renderCatalogue();
    await flushPromises();

    const infinite = wrapper.get('ion-infinite-scroll').element;
    const refresher = wrapper.get('ion-refresher').element;
    const completeInfinite = vi.fn().mockResolvedValue(undefined);
    const completeRefresh = vi.fn().mockResolvedValue(undefined);
    Object.assign(infinite, { complete: completeInfinite });
    Object.assign(refresher, { complete: completeRefresh });

    infinite.dispatchEvent(new CustomEvent('ionInfinite'));
    await flushPromises();
    expect(get).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    expect(completeInfinite).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Dune');

    refresher.dispatchEvent(new CustomEvent('ionRefresh'));
    await flushPromises();
    expect(get).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }));
    expect(completeRefresh).toHaveBeenCalledTimes(1);

    infinite.dispatchEvent(new CustomEvent('ionInfinite'));
    expect(wrapper.getComponent(IonInfiniteScrollContent).props('loadingText')).toBe('Cargando más obras…');
    pageTwo.resolve({ works: [], pagination: { ...catalogue.pagination, page: 2 } });
    await flushPromises();
    expect(completeInfinite).toHaveBeenCalledTimes(2);
    expect(wrapper.getComponent(IonInfiniteScroll).props('disabled')).toBe(true);

    refresher.dispatchEvent(new CustomEvent('ionRefresh'));
    await flushPromises();
    expect(completeRefresh).toHaveBeenCalledTimes(2);
    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo cargar');
  });

  it('click en tarjeta navega a detalle con id correcto', async () => {
    const _get = vi.spyOn(workService, 'getWorks').mockResolvedValue(catalogue);
    const wrapper = renderCatalogue();
    await flushPromises();

    const card = wrapper.get('ion-card');
    await card.trigger('click');
    await flushPromises();

    expect(wrapper.vm.$route.name).toBe('WorkDetail');
    expect(wrapper.vm.$route.params.id).toBe('1');
  });
});
