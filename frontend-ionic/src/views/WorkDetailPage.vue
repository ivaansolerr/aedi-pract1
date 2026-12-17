<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/works" />
        </ion-buttons>
        <ion-title>{{ work?.title ?? 'Detalle' }}</ion-title>
        <ion-buttons slot="end" v-if="authStore.isAuthenticated && work">
          <ion-button @click="goToEdit" aria-label="Editar obra" data-testid="edit-work-button">
            <ion-icon :icon="createOutline" slot="icon-only" />
          </ion-button>
        </ion-buttons>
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
            :icon="store.errorDetail === WORK_NOT_FOUND ? documentTextOutline : alertCircleOutline"
            size="large"
            aria-hidden="true"
          />
          <p>{{ store.errorDetail }}</p>
          <ion-button v-if="store.errorDetail === WORK_NOT_FOUND" fill="clear" router-link="/tabs/works">
            Volver al catálogo
          </ion-button>
          <ion-button v-else fill="clear" @click="loadWork">Reintentar</ion-button>
        </div>

        <div v-else-if="work" class="work-detail">
          <ion-card>
            <ion-card-header>
              <ion-card-title>{{ work.title }}</ion-card-title>
              <ion-card-subtitle>
                <div class="meta-badges">
                  <span class="badge">
                    <ion-icon :icon="workTypeIcon(work.type)" slot="start" />
                    {{ workTypeLabel(work.type) }}
                  </span>
                  <span class="badge">
                    <ion-icon :icon="bookOutline" slot="start" />
                    {{ work.genre }}
                  </span>
                  <span class="badge">
                    <ion-icon :icon="calendarOutline" slot="start" />
                    {{ work.release_year }}
                  </span>
                </div>
              </ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <p class="synopsis">{{ work.synopsis }}</p>
            </ion-card-content>
          </ion-card>

          <ion-list lines="full" class="meta-list">
            <ion-item>
              <ion-icon :icon="timeOutline" slot="start" color="medium" />
              <ion-label>
                <strong>Duración / Extensión:</strong>
                <span>{{ formatDuration(work.duration) }}</span>
              </ion-label>
            </ion-item>
            <ion-item>
              <ion-icon :icon="calendarOutline" slot="start" color="medium" />
              <ion-label>
                <strong>Creada:</strong>
                <span>{{ formatDate(work.created_at) }}</span>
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
  IonButtons,
} from '@ionic/vue';
import { onIonViewWillEnter } from '@ionic/vue';
import type { RefresherCustomEvent } from '@ionic/vue';
import {
  alertCircleOutline,
  bookOutline,
  calendarOutline,
  createOutline,
  documentTextOutline,
  filmOutline,
  timeOutline,
  tvOutline,
} from 'ionicons/icons';
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import { useAuthStore } from '@/stores/auth';
import { useWorksStore, WORK_NOT_FOUND } from '@/stores/works';

const props = defineProps<{ id: string }>();
const router = useRouter();
const authStore = useAuthStore();
const store = useWorksStore();
const work = computed(() => (store.currentWorkId === props.id ? store.currentWork : null));

const workTypes: Record<string, string> = { movie: 'Película', series: 'Serie', book: 'Libro' };

function goToEdit(): void {
  router.push({ name: 'WorkEdit', params: { id: props.id } });
}
const workTypeIcons: Record<string, string> = { movie: filmOutline, series: tvOutline, book: bookOutline };

function workTypeLabel(type: string): string {
  return workTypes[type] ?? type;
}

function workTypeIcon(type: string): string {
  return workTypeIcons[type] ?? filmOutline;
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
    await loadWork();
  } finally {
    await event.target.complete();
  }
}

function loadWork(): Promise<void> {
  return store.fetchWorkById(props.id);
}

onIonViewWillEnter(() => {
  if (!work.value) return loadWork();
});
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
