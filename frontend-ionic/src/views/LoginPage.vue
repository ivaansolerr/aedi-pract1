<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/account" />
        </ion-buttons>
        <ion-title>Iniciar sesión</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div class="login-container">
        <ion-card>
          <ion-card-header>
            <ion-card-subtitle>Acceso de miembros</ion-card-subtitle>
            <ion-card-title>Debates de Ficción</ion-card-title>
          </ion-card-header>

          <ion-card-content>
            <p class="subtitle-text">Inicia sesión con tu cuenta para gestionar obras y participar en debates.</p>

            <div v-if="authStore.errorMessage" class="error-banner" data-testid="login-error-banner" role="alert">
              <ion-icon :icon="alertCircleOutline" color="danger" />
              <div class="error-banner-body">
                <ion-text color="danger">
                  <p class="error-banner-text">{{ authStore.errorMessage }}</p>
                </ion-text>
                <ion-button
                  fill="clear"
                  size="small"
                  color="danger"
                  data-testid="login-retry-button"
                  :disabled="authStore.isLoading"
                  @click="handleLogin"
                >
                  Reintentar
                </ion-button>
              </div>
            </div>

            <form novalidate @submit.prevent="handleLogin">
              <ion-list lines="none" class="form-list">
                <ion-item class="form-item">
                  <ion-input
                    v-model="email"
                    type="email"
                    label="Correo electrónico"
                    label-placement="stacked"
                    placeholder="ejemplo@test.com"
                    autocomplete="email"
                    data-testid="login-email-input"
                    :disabled="authStore.isLoading"
                    @ionInput="clearFieldError('email')"
                  />
                </ion-item>
                <ion-text v-if="validationErrors.email" color="danger">
                  <p class="field-error" data-testid="email-error">{{ validationErrors.email }}</p>
                </ion-text>

                <ion-item class="form-item">
                  <ion-input
                    v-model="password"
                    type="password"
                    label="Contraseña"
                    label-placement="stacked"
                    placeholder="Introduce tu contraseña"
                    autocomplete="current-password"
                    data-testid="login-password-input"
                    :disabled="authStore.isLoading"
                    @ionInput="clearFieldError('password')"
                  />
                </ion-item>
                <ion-text v-if="validationErrors.password" color="danger">
                  <p class="field-error" data-testid="password-error">{{ validationErrors.password }}</p>
                </ion-text>
              </ion-list>

              <ion-button
                type="submit"
                expand="block"
                class="submit-button"
                data-testid="login-submit-button"
                :disabled="authStore.isLoading"
              >
                <ion-spinner v-if="authStore.isLoading" name="crescent" slot="start" />
                <ion-icon v-else slot="start" :icon="logInOutline" />
                {{ authStore.isLoading ? 'Iniciando sesión...' : 'Iniciar sesión' }}
              </ion-button>
            </form>
          </ion-card-content>
        </ion-card>

        <ion-card v-if="demoCredentials">
          <ion-card-header>
            <ion-card-subtitle>Ayuda para pruebas</ion-card-subtitle>
            <ion-card-title>Credenciales de prueba</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p class="demo-line">
              <strong>Correo:</strong> <code>{{ demoCredentials.email }}</code>
            </p>
            <p class="demo-line">
              <strong>Contraseña:</strong> <code>{{ demoCredentials.password }}</code>
            </p>
            <ion-button
              fill="outline"
              size="small"
              data-testid="fill-demo-button"
              :disabled="authStore.isLoading"
              @click="fillDemoCredentials"
            >
              Rellenar credenciales demo
            </ion-button>
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonPage,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
  toastController,
} from '@ionic/vue';
import { alertCircleOutline, logInOutline } from 'ionicons/icons';
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useAuthStore } from '@/stores/auth';

interface ValidationErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const email = ref('');
const demoCredentials = import.meta.env.DEV ? { email: 'ana@test.com', password: '12345678' } : null;
const password = ref('');
const validationErrors = ref<ValidationErrors>({});

function clearFieldError(field: keyof ValidationErrors): void {
  if (validationErrors.value[field]) {
    validationErrors.value = {
      ...validationErrors.value,
      [field]: undefined,
    };
  }
}

function validateForm(): boolean {
  const errors: ValidationErrors = {};
  const trimmedEmail = email.value.trim();

  if (!trimmedEmail) {
    errors.email = 'El correo electrónico es obligatorio.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'El formato del correo electrónico no es válido.';
  }

  if (!password.value) {
    errors.password = 'La contraseña es obligatoria.';
  }

  validationErrors.value = errors;
  return Object.keys(errors).length === 0;
}

function resolveRedirectPath(): string {
  const redirectQuery = route.query.redirect;
  if (typeof redirectQuery === 'string' && redirectQuery.startsWith('/')) {
    return redirectQuery;
  }
  return '/tabs/account';
}

async function presentSuccessToast(username: string): Promise<void> {
  try {
    const toast = await toastController.create({
      message: `Sesión iniciada como ${username}.`,
      duration: 2500,
      color: 'success',
    });
    await toast.present();
  } catch {
    // En entornos de test sin overlay completo no bloqueamos la navegación.
  }
}

async function handleLogin(): Promise<void> {
  if (authStore.isLoading) {
    return;
  }

  if (!validateForm()) {
    return;
  }

  try {
    const response = await authStore.login({
      email: email.value.trim(),
      password: password.value,
    });
    if (!response) {
      return;
    }

    await presentSuccessToast(response.user.username);
    await router.replace(resolveRedirectPath());
  } catch {
    // El mensaje de error queda reactivamente en authStore.errorMessage.
  }
}

function fillDemoCredentials(): void {
  if (demoCredentials) {
    email.value = demoCredentials.email;
    password.value = demoCredentials.password;
    validationErrors.value = {};
    authStore.clearError();
  }
}
</script>

<style scoped>
.login-container {
  max-width: 520px;
  margin: 0 auto;
}

.subtitle-text {
  margin: 0 0 1rem;
  line-height: 1.5;
}

.form-list {
  padding: 0;
  background: transparent;
}

.form-item {
  --padding-start: 0;
  --inner-padding-end: 0;
  margin-bottom: 0.25rem;
}

.field-error {
  margin: 0 0 0.75rem;
  font-size: 0.85rem;
}

.submit-button {
  margin-top: 1rem;
}

.error-banner {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 8px;
  background: rgba(var(--ion-color-danger-rgb), 0.1);
  margin-bottom: 1rem;
}

.error-banner-body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.error-banner-text {
  margin: 0;
  font-size: 0.9rem;
}

.demo-line {
  margin: 0 0 0.5rem;
}
</style>
