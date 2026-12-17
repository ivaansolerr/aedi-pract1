import { IonButton, IonInput, IonicVue } from '@ionic/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import router from '@/router';
import authService from '@/services/authService';
import { useAuthStore } from '@/stores/auth';
import LoginPage from '@/views/LoginPage.vue';

describe('LoginPage.vue', () => {
  beforeEach(async () => {
    localStorage.clear();
    vi.restoreAllMocks();
    const pinia = createPinia();
    setActivePinia(pinia);
    await router.push('/login');
    await router.isReady();
  });

  it('valida campos obligatorios y formato de correo sin enviar petición al backend', async () => {
    const loginSpy = vi.spyOn(authService, 'login');
    const pinia = createPinia();
    setActivePinia(pinia);

    const wrapper = mount(LoginPage, {
      global: {
        plugins: [pinia, IonicVue, router],
      },
    });

    await wrapper.find('form').trigger('submit');
    expect(wrapper.find('[data-testid="email-error"]').text()).toContain('obligatorio');
    expect(wrapper.find('[data-testid="password-error"]').text()).toContain('obligatoria');
    expect(loginSpy).not.toHaveBeenCalled();

    const inputs = wrapper.findAllComponents(IonInput);
    await inputs[0].vm.$emit('update:modelValue', 'correo-invalido');
    await inputs[1].vm.$emit('update:modelValue', '12345678');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.find('[data-testid="email-error"]').text()).toContain('no es válido');
    expect(loginSpy).not.toHaveBeenCalled();
  });

  it('muestra indicador de carga y deshabilita envíos simultáneos mientras autentica', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const loginSpy = vi.spyOn(authService, 'login');
    const authStore = useAuthStore();
    authStore.isLoading = true;

    const wrapper = mount(LoginPage, {
      global: {
        plugins: [pinia, IonicVue, router],
      },
    });

    const submitButton = wrapper
      .findAllComponents(IonButton)
      .find((button) => button.attributes('data-testid') === 'login-submit-button');
    expect(submitButton?.props('disabled')).toBe(true);
    expect(wrapper.find('ion-spinner').exists()).toBe(true);
    expect(wrapper.text()).toContain('Iniciando sesión...');

    await wrapper.find('form').trigger('submit');
    expect(loginSpy).not.toHaveBeenCalled();
  });

  it('muestra error comprensible ante credenciales incorrectas y permite reintentar', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const loginSpy = vi
      .spyOn(authService, 'login')
      .mockRejectedValueOnce(new Error('Credenciales incorrectas.'))
      .mockResolvedValueOnce({
        token: 'jwt-reintento',
        user: { id: 'u1', username: 'ana', email: 'ana@test.com' },
      });

    const replaceSpy = vi.spyOn(router, 'replace');

    const wrapper = mount(LoginPage, {
      global: {
        plugins: [pinia, IonicVue, router],
      },
    });

    const inputs = wrapper.findAllComponents(IonInput);
    await inputs[0].vm.$emit('update:modelValue', 'ana@test.com');
    await inputs[1].vm.$emit('update:modelValue', 'incorrecta');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.find('[data-testid="login-error-banner"]').text()).toContain('Credenciales incorrectas.');

    await wrapper.find('[data-testid="login-retry-button"]').trigger('click');
    await flushPromises();

    expect(loginSpy).toHaveBeenCalledTimes(2);
    expect(replaceSpy).toHaveBeenCalledWith('/tabs/account');
  });

  it('autorrellena credenciales demo, autentica y redirige a la ruta solicitada', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    await router.push('/login?redirect=/tabs/account/session');
    vi.spyOn(authService, 'login').mockResolvedValue({
      token: 'jwt-demo',
      user: { id: 'u1', username: 'ana', email: 'ana@test.com' },
    });
    const replaceSpy = vi.spyOn(router, 'replace');

    const wrapper = mount(LoginPage, {
      global: {
        plugins: [pinia, IonicVue, router],
      },
    });

    await wrapper.find('[data-testid="fill-demo-button"]').trigger('click');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(authService.login).toHaveBeenCalledWith({
      email: 'ana@test.com',
      password: '12345678',
    });
    expect(replaceSpy).toHaveBeenCalledWith('/tabs/account/session');
  });
});
