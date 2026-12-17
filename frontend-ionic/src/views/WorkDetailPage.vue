<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/works" />
        </ion-buttons>
        <ion-title>{{ store.currentWork?.title ?? 'Detalle' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="refresh">
        <ion-refresher-content />
      </ion-refresher>

      <div class="detail ion-padding">
        <div v-if="store.loadingDetail" class="status" role="status">
          <ion-spinner aria-hidden="true" />
          <span>Cargando obra…</span>
        </div>

        <div v-else-if="store.errorDetail" class="status" role="alert">
          <ion-icon
            :name="store.errorDetail === 'Obra no encontrada' ? 'document-text-outline' : 'alert-circle-outline'"
            size="large"
            aria-hidden="true"
          />
          <p>{{ store.errorDetail }}</p>
          <ion-button fill="clear" @click="store.fetchWorkById(route.params.id as string)">
            {{ store.errorDetail === 'Obra no encontrada' ? 'Volver al catálogo' : 'Reintentar' }}
          </ion-button>
        </div>

        <div v-else-if="store.currentWork" class="work-detail">
          <ion-card>
            <ion-card-header>
              <ion-card-title>{{ store.currentWork.title }}</ion-card-title>
              <ion-card-subtitle>
                <div class="meta-badges">
                  <span class="badge">
                    <ion-icon :name="workTypeIcon(store.currentWork.type)" slot="start" />
                    {{ workTypeLabel(store.currentWork.type) }}
                  </span>
                  <span class="badge">
                    <ion-icon name="book-outline" slot="start" />
                    {{ store.currentWork.genre }}
                  </span>
                  <span class="badge">
                    <ion-icon name="calendar-outline" slot="start" />
                    {{ store.currentWork.release_year }}
                  </span>
                </div>
              </ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <p class="synopsis">{{ store.currentWork.synopsis }}</p>
            </ion-card-content>
          </ion-card>

          <ion-list lines="full" class="meta-list">
            <ion-item>
              <ion-icon name="time-outline" slot="start" color="medium" />
              <ion-label>
                <strong>Duración / Extensión:</strong>
                <span>{{ formatDuration(store.currentWork.duration) }}</span>
              </ion-label>
            </ion-item>
            <ion-item>
              <ion-icon name="calendar-outline" slot="start" color="medium" />
              <ion-label>
                <strong>Creada:</strong>
                <span>{{ formatDate(store.currentWork.created_at) }}</span>
              </ion-label>
            </ion-item>
          </ion-list>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBackButton,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { onIonViewWillEnter, onIonViewWillLeave } from '@ionic/vue';
import { onMounted } from 'vue';
import { useRoute } from 'vue-router';

import { useWorksStore } from '@/stores/works';

const route = useRoute();
const store = useWorksStore();

const workTypes: Record<string, string> = { movie: 'Película', series: 'Serie', book: 'Libro' };
const workTypeIcons: Record<string, string> = { movie: 'film-outline', series: 'tv-outline', book: 'book-outline' };

function workTypeLabel(type: string): string {
  return workTypes[type] ?? type;
}

function workTypeIcon(type: string): string {
  return workTypeIcons[type] ?? 'film-outline';
}

function formatDuration(duration: string | number): string {
  if (typeof duration === 'number') {
    return `${duration} min`;
  }
  return duration;
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return 'Desconocida';
  try {
    return new Date(dateStr).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

async function refresh(event: RefresherCustomEvent): Promise<void> {
  try {
    await store.fetchWorkById(route.params.id as string);
  } finally {
    await event.target.complete();
  }
}

// Safe lifecycle hooks that work in test environment
const safeOnIonViewWillEnter = (callback: () => Promise<void> | void) => {
  try {
    onIonViewWillEnter(callback);
  } catch {
    // Fallback for test environment
    onMounted(callback);
  }
};

const safeOnIonViewWillLeave = (callback: () => void) => {
  try {
    onIonViewWillLeave(callback);
  } catch {
    // No-op in test environment
  }
};

safeOnIonViewWillEnter(async () => {
  const id = route.params.id as string;
  if (store.currentWorkId !== id) {
    await store.fetchWorkById(id);
  }
});

safeOnIonViewWillLeave(() => {
  // No limpiar currentWork para conservar estado al volver al catálogo
});

import type { RefresherCustomEvent } from '@ionic/vue';
</script>

<style scoped>
.detail {
  max-width: 44rem;
  margin: 0 auto;
}

.meta-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.8rem;
  padding: 0.25rem 0.5rem;
  border-radius: 0.5rem;
  background: var(--ion-color-step-150, #f0f0f0);
  color: var(--ion-text-color, #000);
}

.badge ion-icon {
  font-size: 1rem;
}

.synopsis {
  margin-top: 0.5rem;
  line-height: 1.5;
}

.meta-list {
  margin-top: 1rem;
  background: var(--ion-background-color, #fff);
  border-radius: 0.5rem;
  overflow: hidden;
}

.meta-list ion-item {
  --padding-start: 0;
  --padding-end: 0;
}

.meta-list ion-label {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.meta-list ion-label span {
  color: var(--ion-color-medium, #666);
  font-weight: 400;
}

.status {
  text-align: center;
  padding: 2rem 1rem;
}

.status ion-spinner {
  display: block;
  margin: 0 auto 1rem;
}

.status ion-icon {
  display: block;
  margin: 0 auto 1rem;
  color: var(--ion-color-medium, #666);
}

.status p {
  margin: 0 0 1rem;
  color: var(--ion-text-color, #000);
}
</style>
