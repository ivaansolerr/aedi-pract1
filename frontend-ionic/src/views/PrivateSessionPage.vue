<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/account" />
        </ion-buttons>
        <ion-title>Sesión privada</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div v-if="authStore.isAuthenticated" class="private-container" data-testid="private-session-card">
        <ion-card>
          <ion-card-header>
            <ion-card-subtitle>Área privada protegida</ion-card-subtitle>
            <ion-card-title>{{ authStore.user?.username || 'Sesión verificada' }}</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p class="detail-line"><strong>Identificador:</strong> {{ authStore.user?.id || 'No disponible' }}</p>
            <p class="detail-line">
              <strong>Correo electrónico:</strong> {{ authStore.user?.email || 'No disponible' }}
            </p>
            <p class="detail-line">
              Esta vista solo es accesible con una sesión JWT activa y queda bloqueada al cerrar sesión.
            </p>

            <ion-button expand="block" color="danger" data-testid="private-logout-button" @click="handleLogout">
              <ion-icon slot="start" :icon="logOutOutline" />
              Cerrar sesión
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
  IonPage,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import { logOutOutline } from 'ionicons/icons';
import { watch } from 'vue';
import { useRouter } from 'vue-router';

import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();

function redirectIfUnauthenticated(): void {
  if (!authStore.isAuthenticated) {
    void router.replace({
      path: '/login',
      query: { redirect: '/tabs/account/session' },
    });
  }
}

onIonViewWillEnter(() => {
  redirectIfUnauthenticated();
});

watch(
  () => authStore.isAuthenticated,
  (authenticated) => {
    if (!authenticated && router.currentRoute.value.name === 'PrivateSession') {
      void router.replace('/tabs/account');
    }
  },
);

async function handleLogout(): Promise<void> {
  authStore.logout();
  await router.replace('/tabs/account');
}
</script>

<style scoped>
.private-container {
  max-width: 560px;
  margin: 0 auto;
}

.detail-line {
  margin: 0 0 0.75rem;
  line-height: 1.5;
}
</style>
