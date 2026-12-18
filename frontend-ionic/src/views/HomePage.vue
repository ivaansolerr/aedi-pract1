<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>Debates de Ficción</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <ion-header collapse="condense">
        <ion-toolbar>
          <ion-title size="large">Debates de Ficción</ion-title>
        </ion-toolbar>
      </ion-header>

      <div class="home-container">
        <ion-card>
          <ion-card-header>
            <ion-card-subtitle>Plataforma comunitaria móvil</ion-card-subtitle>
            <ion-card-title>Debates de Ficción</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p class="intro-text">
              El punto de encuentro para descubrir películas, series y libros, explorar fichas técnicas y debatir con
              otros aficionados.
            </p>
            <p class="session-summary" data-testid="home-session-summary">
              <template v-if="authStore.isAuthenticated">
                Sesión iniciada como <strong>{{ authStore.user?.username || 'miembro' }}</strong>.
              </template>
              <template v-else> Navegando como <strong>visitante</strong>. </template>
            </p>
            <div class="quick-actions">
              <ion-button expand="block" router-link="/tabs/works">
                <ion-icon slot="start" :icon="libraryOutline" />
                Explorar obras
              </ion-button>
              <ion-button expand="block" fill="outline" router-link="/tabs/account">
                <ion-icon slot="start" :icon="personCircleOutline" />
                {{ authStore.isAuthenticated ? 'Mi cuenta' : 'Acceder a mi cuenta' }}
              </ion-button>
            </div>
          </ion-card-content>
        </ion-card>

        <ion-card data-testid="backend-status-card">
          <ion-card-header>
            <ion-card-subtitle>Conectividad con API REST</ion-card-subtitle>
            <ion-card-title>Estado del servidor</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <div v-if="isChecking" class="status-row">
              <ion-spinner name="crescent" />
              <span>Comprobando conexión con el backend...</span>
            </div>

            <div v-else class="status-content">
              <div class="status-row">
                <ion-chip :color="healthStatus?.available ? 'success' : 'danger'">
                  <ion-icon :icon="healthStatus?.available ? checkmarkCircleOutline : alertCircleOutline" />
                  <ion-label>
                    {{ healthStatus?.available ? 'Backend conectado' : 'Backend desconectado' }}
                  </ion-label>
                </ion-chip>
              </div>
              <p v-if="healthStatus && !healthStatus.available && healthStatus.message" class="status-detail">
                {{ healthStatus.message }}
              </p>
              <ion-button fill="clear" size="small" data-testid="retry-health-button" @click="verifyBackendConnection">
                <ion-icon slot="start" :icon="refreshOutline" />
                Reintentar conexión
              </ion-button>
            </div>
          </ion-card-content>
        </ion-card>
      </div>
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
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  libraryOutline,
  personCircleOutline,
  refreshOutline,
} from 'ionicons/icons';
import { onMounted, ref } from 'vue';

import { healthService } from '@/services/healthService';
import { useAuthStore } from '@/stores/auth';
import type { HealthStatus } from '@/types/models';

const authStore = useAuthStore();
const isChecking = ref(true);
const healthStatus = ref<HealthStatus | null>(null);

async function verifyBackendConnection(): Promise<void> {
  isChecking.value = true;
  healthStatus.value = await healthService.checkHealth();
  isChecking.value = false;
  if (healthStatus.value.available && authStore.sessionPending) {
    await authStore.fetchCurrentUser().catch(() => undefined);
  }
}

onMounted(() => {
  void verifyBackendConnection();
});
</script>

<style scoped>
.home-container {
  max-width: 680px;
  margin: 0 auto;
}

.intro-text {
  margin: 0 0 0.5rem;
  line-height: 1.5;
}

.session-summary {
  margin: 0 0 1rem;
  font-size: 0.92rem;
  color: var(--ion-color-medium);
}

.quick-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.status-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
}

.status-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.status-detail {
  margin: 0;
  font-size: 0.875rem;
  color: var(--ion-color-medium);
}
</style>
