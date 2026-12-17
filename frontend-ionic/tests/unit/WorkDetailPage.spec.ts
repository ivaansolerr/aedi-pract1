import { IonBackButton, IonButton, IonicVue } from '@ionic/vue';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';

import router from '@/router';
import { workService } from '@/services/workService';
import type { Work } from '@/types/models';
import WorkDetailPage from '@/views/WorkDetailPage.vue';

vi.mock(import('@ionic/vue'), async (importOriginal) => {
  const { onMounted } = await import('vue');
  return { ...(await importOriginal()), onIonViewWillEnter: onMounted };
});

enableAutoUnmount(afterEach);
afterEach(() => vi.restoreAllMocks());

const work: Work = {
  id: '123',
  title: 'Dune',
  type: 'book',
  genre: 'Ficción',
  release_year: 1965,
  duration: '412 páginas',
  synopsis: 'Una novela de ciencia ficción épica.',
  created_at: '2024-01-15T10:00:00Z',
};

function mountDetail(id = work.id) {
  return mount(WorkDetailPage, {
    props: { id },
    global: { plugins: [createPinia(), IonicVue, router] },
  });
}

describe('WorkDetailPage', () => {
  it('muestra la carga y luego todos los campos de la obra', async () => {
    const pending = Promise.withResolvers<Work>();
    const get = vi.spyOn(workService, 'getWorkById').mockReturnValue(pending.promise);
    const wrapper = mountDetail();
    await flushPromises();
    expect(wrapper.get('[role="status"]').text()).toContain('Cargando obra');

    pending.resolve(work);
    await flushPromises();
    expect(get).toHaveBeenCalledWith(work.id);
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
    for (const field of [work.title, 'Libro', work.genre, '1965', work.duration, work.synopsis]) {
      expect(wrapper.text()).toContain(field);
    }
    expect(wrapper.getComponent(IonBackButton).attributes('default-href')).toBe('/tabs/works');
  });

  it('enlaza al catálogo si la obra no existe', async () => {
    const get = vi.spyOn(workService, 'getWorkById').mockRejectedValue({ response: { status: 404 } });
    const wrapper = mountDetail('missing');
    await flushPromises();
    const button = wrapper.getComponent(IonButton);

    expect(wrapper.get('[role="alert"]').text()).toContain('Obra no encontrada');
    expect(button.text()).toBe('Volver al catálogo');
    expect(button.props('routerLink')).toBe('/tabs/works');
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('reintenta la consulta si hay un error de red', async () => {
    const get = vi.spyOn(workService, 'getWorkById').mockRejectedValueOnce(new Error('Network Error'));
    get.mockResolvedValue(work);
    const wrapper = mountDetail();
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain('Comprueba tu conexión');
    await wrapper.getComponent(IonButton).trigger('click');
    await flushPromises();
    expect(get).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain(work.title);
  });
});
