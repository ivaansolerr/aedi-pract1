<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Debates</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="refresh">
        <ion-refresher-content />
      </ion-refresher>

      <div class="debates ion-padding" data-testid="debates-list">
        <h1>Debates</h1>
        <ion-button v-if="auth.isAuthenticated" :router-link="{ name: 'DebateCreate', query: route.query }">
          Crear debate
        </ion-button>
        <debate-work-picker v-model="selectedWork" allow-clear empty-label="Todas las obras" />

        <p v-if="store.loading && !store.debates.length" role="status">
          <ion-spinner aria-hidden="true" /> Cargando debates…
        </p>
        <div v-else-if="store.listError" role="alert">
          <p>{{ store.listError }}</p>
          <ion-button fill="outline" @click="store.retry()">Reintentar</ion-button>
        </div>
        <p v-else-if="!store.debates.length" role="status">
          {{ selectedWork ? 'No hay debates para esta obra.' : 'Todavía no hay debates.' }}
        </p>

        <ion-card
          v-for="debate in store.debates"
          :key="debate.id"
          button
          :router-link="{ name: 'DebateDetail', params: { id: debate.id }, query: route.query }"
        >
          <ion-card-header>
            <ion-card-title>{{ debate.title }}</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p class="description">{{ debate.description }}</p>
            <debate-facts :debate="debate" />
          </ion-card-content>
        </ion-card>

        <ion-infinite-scroll :disabled="!store.hasMore || Boolean(store.listError)" @ionInfinite="loadNext">
          <ion-infinite-scroll-content loading-text="Cargando más debates…" />
        </ion-infinite-scroll>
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
  IonCardTitle,
  IonContent,
  IonHeader,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import type { InfiniteScrollCustomEvent, RefresherCustomEvent } from '@ionic/vue';
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import DebateFacts from '@/components/DebateFacts.vue';
import DebateWorkPicker from '@/components/DebateWorkPicker.vue';
import { useAuthStore } from '@/stores/auth';
import { useDebatesStore } from '@/stores/debates';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const store = useDebatesStore();
const selectedWork = computed({
  get: () =>
    route.name === 'Debates' && typeof route.query.work_id === 'string' ? route.query.work_id : (store.workId ?? ''),
  set: (id: string) => {
    void router.replace({ name: 'Debates', query: id ? { work_id: id } : {} });
  },
});

function syncFilter(): void {
  if (route.name === 'Debates') {
    const id = typeof route.query.work_id === 'string' ? route.query.work_id : undefined;
    void store.showList(id || undefined);
  }
}

onIonViewWillEnter(syncFilter);
watch(() => route.query.work_id, syncFilter);

async function refresh(event: RefresherCustomEvent): Promise<void> {
  try {
    await store.refresh();
  } finally {
    await event.target.complete();
  }
}

async function loadNext(event: InfiniteScrollCustomEvent): Promise<void> {
  try {
    await store.loadMore();
  } finally {
    await event.target.complete();
  }
}
</script>

<style scoped>
.debates {
  max-width: 44rem;
  margin-inline: auto;
}

ion-card {
  margin-inline: 0;
  overflow-wrap: anywhere;
}

.description {
  white-space: pre-wrap;
  margin-bottom: 0.75rem;
}
</style>
