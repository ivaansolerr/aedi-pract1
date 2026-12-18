<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>Cuenta</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <ion-header collapse="condense">
        <ion-toolbar>
          <ion-title size="large">Cuenta</ion-title>
        </ion-toolbar>
      </ion-header>

      <div class="account-container">
        <ion-card v-if="authStore.isAuthenticated" data-testid="account-authenticated-card">
          <ion-card-header>
            <ion-card-subtitle>Miembro conectado</ion-card-subtitle>
            <ion-card-title>{{ authStore.user?.username || 'Usuario autenticado' }}</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <div class="status-badge">
              <ion-chip color="success">
                <ion-icon :icon="checkmarkCircleOutline" />
                <ion-label>Sesión activa</ion-label>
              </ion-chip>
            </div>

            <p v-if="authStore.user?.email" class="account-detail">
              <strong>Correo:</strong> {{ authStore.user.email }}
            </p>

            <push-settings
              v-if="authStore.token"
              :key="authStore.user?.id ?? authStore.token"
              :token="authStore.token"
            />

            <div class="account-actions">
              <ion-button
                expand="block"
                fill="outline"
                router-link="/tabs/account/session"
                data-testid="private-session-link"
              >
                <ion-icon slot="start" :icon="shieldCheckmarkOutline" />
                Ver detalles privados de sesión
              </ion-button>

              <ion-button expand="block" color="danger" data-testid="logout-button" @click="handleLogout">
                <ion-icon slot="start" :icon="logOutOutline" />
                Cerrar sesión
              </ion-button>
            </div>
          </ion-card-content>
        </ion-card>

        <ion-card v-else data-testid="account-visitor-card">
          <ion-card-header>
            <ion-card-subtitle>Modo visitante</ion-card-subtitle>
            <ion-card-title>Accede con tu cuenta</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p class="account-detail">
              Actualmente estás navegando como visitante. Inicia sesión para acceder a las funciones privadas de tu
              cuenta.
            </p>

            <ion-button expand="block" router-link="/login" data-testid="go-to-login-button">
              <ion-icon slot="start" :icon="logInOutline" />
              Iniciar sesión
            </ion-button>
          </ion-card-content>
        </ion-card>
      </div>

      <ion-toast
        :is-open="showLogoutToast"
        message="Has cerrado sesión correctamente."
        :duration="2500"
        color="medium"
        @didDismiss="showLogoutToast = false"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonPage,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/vue';
import { checkmarkCircleOutline, logInOutline, logOutOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import PushSettings from '@/components/PushSettings.vue';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();
const showLogoutToast = ref(false);

async function handleLogout(): Promise<void> {
  authStore.logout();
  showLogoutToast.value = true;
  await router.replace('/tabs/account');
}
</script>

<style scoped>
.account-container {
  max-width: 560px;
  margin: 0 auto;
}

.status-badge {
  margin-bottom: 0.75rem;
}

.account-detail {
  margin: 0 0 1rem;
  line-height: 1.5;
}

.account-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
</style>
