import { IonInput, IonSelect, IonTextarea, IonicVue } from '@ionic/vue';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import router from '@/router';
import { workService } from '@/services/workService';
import { useWorksStore } from '@/stores/works';
import WorkFormPage from '@/views/WorkFormPage.vue';

vi.mock(import('@ionic/vue'), async (importOriginal) => {
  const { onMounted } = await import('vue');
  return { ...(await importOriginal()), onIonViewWillEnter: onMounted };
});

enableAutoUnmount(afterEach);

const work = {
  id: '123',
  title: 'Dune',
  type: 'book',
  genre: 'Ficción',
  release_year: 1965,
  duration: '412 páginas',
  synopsis: 'Una novela de ciencia ficción.',
};

describe('WorkFormPage', () => {
  let pinia: ReturnType<typeof createPinia>;

  beforeEach(() => {
    localStorage.setItem('auth_token', 'test-token');
    localStorage.setItem('auth_user', JSON.stringify({ id: '1', username: 'test' }));
    pinia = createPinia();
    setActivePinia(pinia);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  function mountForm(id?: string) {
    return mount(WorkFormPage, {
      props: { id },
      global: { plugins: [pinia, IonicVue, router] },
    });
  }

  it('muestra errores junto a los campos y rechaza un año decimal', async () => {
    const save = vi.spyOn(useWorksStore(), 'createWork');
    const wrapper = mountForm();
    const [title, genre, year, duration] = wrapper.findAllComponents(IonInput);
    title.vm.$emit('update:modelValue', 'A');
    genre.vm.$emit('update:modelValue', work.genre);
    year.vm.$emit('update:modelValue', '1965.5');
    duration.vm.$emit('update:modelValue', work.duration);
    wrapper.getComponent(IonSelect).vm.$emit('update:modelValue', work.type);
    wrapper.getComponent(IonTextarea).vm.$emit('update:modelValue', 'Breve');
    await wrapper.get('form').trigger('submit');
    expect(wrapper.get('[data-testid="title-error"]').text()).toContain('2 caracteres');
    expect(wrapper.get('[data-testid="synopsis-error"]').text()).toContain('10 caracteres');
    expect(wrapper.get('[data-testid="release_year-error"]').text()).toContain('número entero');
    expect(save).not.toHaveBeenCalled();
  });

  it('precarga los valores de edición y confirma el guardado con el ID correcto', async () => {
    const get = vi.spyOn(workService, 'getWorkById').mockResolvedValue(work);
    const save = vi.spyOn(useWorksStore(), 'updateWork').mockResolvedValue({ ...work, title: 'Dune revisada' });
    vi.spyOn(router, 'replace').mockResolvedValue(undefined);
    const wrapper = mountForm(work.id);
    await flushPromises();

    expect(get).toHaveBeenCalledWith(work.id);
    expect(wrapper.findAllComponents(IonInput).map((field) => field.props('modelValue'))).toEqual([
      'Dune',
      'Ficción',
      '1965',
      '412 páginas',
    ]);
    const confirm = vi.spyOn(window, 'confirm');
    expect(wrapper.vm.confirmLeave()).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    wrapper.findAllComponents(IonInput)[0].vm.$emit('update:modelValue', 'Dune revisada');
    await wrapper.get('form').trigger('submit');
    expect(save).toHaveBeenCalledWith(work.id, expect.objectContaining({ title: 'Dune revisada', release_year: 1965 }));
  });

  it('muestra el estado 404 y ofrece volver al catálogo', async () => {
    vi.spyOn(workService, 'getWorkById').mockRejectedValue({ response: { status: 404 } });
    const wrapper = mountForm('missing');
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain('Obra no encontrada');
    expect(wrapper.getComponent({ name: 'IonButton' }).props('routerLink')).toBe('/tabs/works');
    expect(wrapper.find('form').exists()).toBe(false);
  });

  it('conserva los datos al fallar el guardado y permite reintentarlo', async () => {
    const service = vi
      .spyOn(workService, 'createWork')
      .mockRejectedValue({ response: { data: { message: 'Sin conexión' } } });
    const wrapper = mountForm();
    const [title, genre, year, duration] = wrapper.findAllComponents(IonInput);
    title.vm.$emit('update:modelValue', 'Dune');
    genre.vm.$emit('update:modelValue', work.genre);
    year.vm.$emit('update:modelValue', '1965');
    duration.vm.$emit('update:modelValue', work.duration);
    wrapper.getComponent(IonSelect).vm.$emit('update:modelValue', work.type);
    wrapper.getComponent(IonTextarea).vm.$emit('update:modelValue', work.synopsis);

    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain('Sin conexión');
    expect(title.props('modelValue')).toBe('Dune');
    await wrapper.get('form').trigger('submit');
    expect(service).toHaveBeenCalledTimes(2);
  });
});
