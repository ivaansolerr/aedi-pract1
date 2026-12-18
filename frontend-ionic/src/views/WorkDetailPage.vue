<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/works" />
        </ion-buttons>
        <ion-title>{{ work?.title ?? 'Detalle' }}</ion-title>
        <ion-buttons slot="end" v-if="authStore.isAuthenticated && work">
          <ion-button
            :disabled="store.deleting || store.loadingDetail"
            @click="actionsOpen = true"
            aria-label="Acciones de la obra"
          >
            <ion-icon :icon="ellipsisVertical" slot="icon-only" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" :disabled="deletingHere" @ionRefresh="refresh">
        <ion-refresher-content />
      </ion-refresher>

      <div class="detail ion-padding">
        <div v-if="deletingHere" class="status" role="status">
          <ion-spinner aria-hidden="true" />
          <span>Eliminando obra…</span>
        </div>
        <div v-else-if="store.loadingDetail" class="status" role="status">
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
          <div v-if="deleteError" class="status" role="alert">
            <p>{{ deleteError }}</p>
            <ion-button v-if="authStore.isAuthenticated" fill="clear" @click="confirmOpen = true">
              Reintentar eliminación
            </ion-button>
          </div>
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
          <share-resource-button :content="workShareContent(work)" />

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
          <div class="debate-actions">
            <ion-button fill="outline" :router-link="{ name: 'Debates', query: { work_id: work.id } }">
              Ver debates
            </ion-button>
            <ion-button
              v-if="authStore.isAuthenticated"
              :router-link="{ name: 'DebateCreate', query: { work_id: work.id } }"
            >
              Crear debate
            </ion-button>
          </div>
        </div>
      </div>
    </ion-content>

    <ion-action-sheet
      :is-open="actionsOpen"
      header="Acciones de la obra"
      :buttons="actions"
      @didDismiss="handleAction"
    />
    <ion-alert
      :is-open="confirmOpen"
      header="¿Eliminar obra?"
      :sub-header="work?.title"
      message="La eliminación es irreversible. También se eliminarán sus debates y demás recursos asociados."
      :buttons="confirmButtons"
      @didDismiss="handleConfirmation"
    />
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonActionSheet,
  IonAlert,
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
  toastController,
} from '@ionic/vue';
import { onIonViewWillEnter } from '@ionic/vue';
import type { RefresherCustomEvent } from '@ionic/vue';
import {
  alertCircleOutline,
  bookOutline,
  calendarOutline,
  documentTextOutline,
  ellipsisVertical,
  filmOutline,
  timeOutline,
  tvOutline,
} from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import ShareResourceButton from '@/components/ShareResourceButton.vue';
import { workShareContent } from '@/services/shareService';
import { useAuthStore } from '@/stores/auth';
import { useWorksStore, WORK_NOT_FOUND } from '@/stores/works';

const props = defineProps<{ id: string }>();
const router = useRouter();
const authStore = useAuthStore();
const store = useWorksStore();
const work = computed(() => (store.currentWorkId === props.id ? store.currentWork : null));
const actionsOpen = ref(false);
const confirmOpen = ref(false);
const deletingHere = ref(false);
const deleteError = ref('');
const actions = [
  { text: 'Editar', role: 'edit' },
  { text: 'Eliminar obra', role: 'destructive' },
  { text: 'Cancelar', role: 'cancel' },
];
const confirmButtons = [
  { text: 'Cancelar', role: 'cancel' },
  { text: 'Eliminar', role: 'confirm', cssClass: 'delete-confirm' },
];

const workTypes: Record<string, string> = { movie: 'Película', series: 'Serie', book: 'Libro' };

function handleAction(event: CustomEvent<{ role?: string }>): void {
  actionsOpen.value = false;
  if (!authStore.isAuthenticated || !work.value || store.deleting) return;
  if (event.detail.role === 'edit') {
    void router.push({ name: 'WorkEdit', params: { id: props.id } });
  } else if (event.detail.role === 'destructive') {
    confirmOpen.value = true;
  }
}

async function handleConfirmation(event: CustomEvent<{ role?: string }>): Promise<void> {
  confirmOpen.value = false;
  if (event.detail.role !== 'confirm' || !authStore.isAuthenticated || !work.value || store.deleting) return;

  const id = props.id;
  deleteError.value = '';
  deletingHere.value = true;
  const result = await store.deleteWork(id);
  deletingHere.value = false;

  if (result.status === 'failed') {
    deleteError.value = result.message;
    return;
  }
  if (result.status === 'unauthorized') {
    deleteError.value = 'Tu sesión ha caducado. Vuelve a iniciar sesión para eliminar la obra.';
    return;
  }
  if (result.status === 'busy') return;

  const current = router.currentRoute.value;
  if (current.name === 'WorkDetail' && current.params.id === id) {
    if (router.options.history.state.back === router.resolve({ name: 'Works' }).fullPath) {
      router.back();
    } else {
      await router.replace({ name: 'Works' });
    }
  }

  const toast = await toastController.create({
    message: result.status === 'deleted' ? 'Obra eliminada correctamente.' : 'La obra ya no existe.',
    color: result.status === 'deleted' ? 'success' : 'warning',
    duration: 2500,
  });
  await toast.present();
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

.debate-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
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

<style>
ion-alert .delete-confirm {
  color: var(--ion-color-danger);
}
</style>
