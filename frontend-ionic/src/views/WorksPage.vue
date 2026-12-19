<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Obras</ion-title>
        <ion-buttons v-if="authStore.isAuthenticated" slot="end">
          <ion-button @click="handleLogout">Cerrar sesión</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="refresh">
        <ion-refresher-content />
      </ion-refresher>

      <ion-fab v-if="authStore.isAuthenticated" vertical="bottom" horizontal="end" slot="fixed">
        <ion-fab-button @click="goToCreate" aria-label="Crear nueva obra" data-testid="create-work-fab">
          <ion-icon :icon="add" />
        </ion-fab-button>
      </ion-fab>

      <div class="catalogue ion-padding" data-testid="works-catalogue">
        <h1>Catálogo de obras</h1>
        <ion-searchbar
          :value="title"
          aria-label="Buscar por título"
          placeholder="Buscar por título"
          @ionInput="searchByTitle"
        />

        <form class="filters" @submit.prevent="applyFilters">
          <ion-select v-model="type" label="Tipo" label-placement="stacked" fill="outline">
            <ion-select-option value="">Todos</ion-select-option>
            <ion-select-option v-for="(label, value) in workTypes" :key="value" :value="value">
              {{ label }}
            </ion-select-option>
          </ion-select>
          <ion-input v-model="genre" label="Género" label-placement="stacked" fill="outline" />
          <ion-input
            v-model="year"
            label="Año de lanzamiento"
            label-placement="stacked"
            fill="outline"
            inputmode="numeric"
            type="number"
          />
          <div class="filter-actions">
            <ion-button type="submit">Aplicar filtros</ion-button>
            <ion-button v-if="canReset" type="button" fill="clear" @click="resetFilters"
              >Restablecer filtros</ion-button
            >
          </div>
        </form>

        <div
          v-if="store.loading === 'initial' || (store.loading === 'refresh' && retrying)"
          class="status"
          role="status"
        >
          <ion-spinner aria-hidden="true" />
          <span>Cargando obras…</span>
        </div>
        <div v-else-if="store.errorMessage" class="status">
          <p role="alert">{{ store.errorMessage }}</p>
          <ion-button fill="outline" @click="retry">Reintentar</ion-button>
        </div>
        <p v-else-if="!store.loading && !store.works.length" class="status" role="status">
          {{
            store.hasFilters ? 'No hay obras que coincidan con los filtros.' : 'Todavía no hay obras en el catálogo.'
          }}
        </p>

        <ion-list v-if="store.works.length" class="work-list" lines="none" aria-label="Obras del catálogo">
          <ion-card
            v-for="work in store.works"
            :key="work.id"
            class="work-card"
            @click="goToDetail(work.id)"
            role="button"
            tabindex="0"
            @keyup.enter="goToDetail(work.id)"
            @keyup.space.prevent="goToDetail(work.id)"
          >
            <ion-card-header>
              <ion-card-title>{{ work.title }}</ion-card-title>
              <ion-card-subtitle
                >{{ workTypes[work.type] ?? work.type }} · {{ work.genre }} · {{ work.release_year }}</ion-card-subtitle
              >
            </ion-card-header>
            <ion-card-content class="synopsis">{{ work.synopsis }}</ion-card-content>
          </ion-card>
        </ion-list>

        <ion-infinite-scroll :disabled="!store.hasMore || Boolean(store.errorMessage)" @ionInfinite="loadMore">
          <ion-infinite-scroll-content loading-text="Cargando más obras…" />
        </ion-infinite-scroll>
        <div v-if="store.loading === 'more' && retrying" class="status" role="status">
          <ion-spinner aria-hidden="true" />
          <span>Cargando más obras…</span>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonInput,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import type { InfiniteScrollCustomEvent, RefresherCustomEvent, SearchbarCustomEvent } from '@ionic/vue';
import { add } from 'ionicons/icons';
import { computed, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useAuthStore } from '@/stores/auth';
import { useWorksStore } from '@/stores/works';

const router = useRouter();
const authStore = useAuthStore();
const workTypes: Record<string, string> = { movie: 'Película', series: 'Serie', book: 'Libro' };
const store = useWorksStore();
const title = ref(store.filters.title);
const type = ref(store.filters.type);
const genre = ref(store.filters.genre);
const year = ref(store.filters.release_year);
const retrying = ref(false);
const canReset = computed(() => store.hasFilters || Boolean(title.value || type.value || genre.value || year.value));
let searchTimer: ReturnType<typeof setTimeout> | undefined;

function goToCreate(): void {
  router.push({ name: 'WorkCreate' });
}

async function handleLogout(): Promise<void> {
  authStore.logout();
  await router.replace({ name: 'Login' });
}

function searchByTitle(event: SearchbarCustomEvent): void {
  title.value = event.detail.value ?? '';
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const search = title.value.trim();
    if (search !== store.filters.title) {
      void store.setFilters({ title: search });
    }
  }, 300);
}

function applyFilters(): void {
  clearTimeout(searchTimer);
  void store.setFilters({
    title: title.value.trim(),
    type: type.value,
    genre: (genre.value ?? '').trim(),
    release_year: String(year.value ?? '').trim(),
  });
}

function resetFilters(): void {
  clearTimeout(searchTimer);
  title.value = '';
  type.value = '';
  genre.value = '';
  year.value = '';
  void store.resetFilters();
}

function goToDetail(id: string): void {
  router.push({ name: 'WorkDetail', params: { id } });
}

async function retry(): Promise<void> {
  retrying.value = true;
  try {
    await store.retry();
  } finally {
    retrying.value = false;
  }
}

async function refresh(event: RefresherCustomEvent): Promise<void> {
  try {
    await store.refresh();
  } finally {
    await event.target.complete();
  }
}

async function loadMore(event: InfiniteScrollCustomEvent): Promise<void> {
  try {
    await store.loadMore();
  } finally {
    await event.target.complete();
  }
}

store.initializeCatalogue();
onUnmounted(() => clearTimeout(searchTimer));
</script>

<style scoped>
.catalogue {
  max-width: 44rem;
  margin: 0 auto;
}

.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.filter-actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

ion-searchbar {
  padding-inline: 0;
}

ion-card {
  margin-inline: 0;
}

.work-list {
  background: transparent;
  padding: 0;
}

.work-card {
  cursor: pointer;
  transition: background 0.15s ease;
}

.work-card:hover {
  background: var(--ion-color-step-100, #f5f5f5);
}

.work-card:focus {
  outline: none;
  box-shadow: 0 0 0 2px var(--ion-color-primary, #3880ff);
}

.synopsis {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  padding-bottom: 0;
  margin-bottom: 1rem;
}

.status {
  text-align: center;
  padding: 1rem 0;
}

.status ion-spinner {
  display: block;
  margin: 0 auto 0.5rem;
}
</style>
