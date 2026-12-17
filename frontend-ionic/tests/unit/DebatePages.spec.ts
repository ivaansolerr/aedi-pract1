import { IonAlert, IonInput, IonTextarea, IonicVue } from '@ionic/vue';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, expect, it, vi } from 'vitest';

import router from '@/router';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '@/services/api';
import { debateService } from '@/services/debateService';
import { workService } from '@/services/workService';
import DebateDetailPage from '@/views/DebateDetailPage.vue';
import DebateFormPage from '@/views/DebateFormPage.vue';

vi.mock(import('@ionic/vue'), async (importOriginal) => {
  const { onMounted } = await import('vue');
  return { ...(await importOriginal()), onIonViewWillEnter: onMounted };
});

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

function loggedInPinia(userId: string) {
  localStorage.setItem(AUTH_TOKEN_KEY, 'token');
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: userId, username: 'Usuario' }));
  const pinia = createPinia();
  setActivePinia(pinia);
  return pinia;
}

const existing = {
  id: 'debate',
  work_id: 'obra',
  user_id: 'autora',
  title: 'Un debate publicado',
  description: 'Un texto de prueba.',
  created_at: '2026-12-17T09:00:00Z',
  author_name: 'Ana',
  work_title: 'Dune',
};

it('valida la longitud tras recortar y conserva el formulario tras un fallo de publicación', async () => {
  vi.spyOn(workService, 'getWorkById').mockResolvedValue({
    id: 'obra',
    title: 'Dune',
    synopsis: 'Sinopsis',
    type: 'book',
    genre: 'Ficción',
    duration: '300 páginas',
    release_year: 1965,
  });
  const create = vi.spyOn(debateService, 'createDebateForWork').mockRejectedValue(new Error('Sin conexión'));
  const wrapper = mount(DebateFormPage, {
    props: { initialWorkId: 'obra' },
    global: { plugins: [loggedInPinia('autora'), IonicVue, router] },
  });
  await flushPromises();
  const title = wrapper.getComponent(IonInput);
  const description = wrapper.getComponent(IonTextarea);
  title.vm.$emit('update:modelValue', ' ab ');
  description.vm.$emit('update:modelValue', ' 1234 ');
  await wrapper.get('form').trigger('submit');
  expect(wrapper.text()).toContain('al menos tres');
  expect(wrapper.text()).toContain('al menos cinco');
  expect(create).not.toHaveBeenCalled();

  title.vm.$emit('update:modelValue', ' ABC ');
  description.vm.$emit('update:modelValue', ' 12345 ');
  await wrapper.get('form').trigger('submit');
  await flushPromises();
  expect(create).toHaveBeenCalledExactlyOnceWith('obra', { title: 'ABC', description: '12345' });
  expect(wrapper.text()).toContain('No se pudo crear el debate');
  expect(title.props('modelValue')).toBe(' ABC ');
  expect(description.props('modelValue')).toBe(' 12345 ');
});

it.each([
  { userId: 'autora', permitted: true },
  { userId: 'otra', permitted: false },
])('comprueba autoría y permite cancelar ($userId)', async ({ userId, permitted }) => {
  vi.spyOn(debateService, 'getDebateById').mockResolvedValue(existing);
  const remove = vi.spyOn(debateService, 'deleteDebate');
  const wrapper = mount(DebateDetailPage, {
    props: { id: 'debate' },
    global: { plugins: [loggedInPinia(userId), IonicVue, router] },
  });
  await flushPromises();
  expect(wrapper.text()).toContain('Por Ana · Dune');
  const button = wrapper.findAll('ion-button').find((entry) => entry.text() === 'Eliminar debate');
  expect(Boolean(button)).toBe(permitted);
  if (button) {
    await button.trigger('click');
    const alert = wrapper.getComponent(IonAlert);
    expect(alert.props('subHeader')).toBe(existing.title);
    expect(alert.props('isOpen')).toBe(true);
    await alert.trigger('didDismiss', { detail: { role: 'cancel' } });
    expect(alert.props('isOpen')).toBe(false);
  }
  expect(remove).not.toHaveBeenCalled();
});
