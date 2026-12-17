<template>
  <div class="work-picker">
    <strong>Obra asociada</strong>
    <p>{{ selectedTitle || (modelValue ? 'Obra seleccionada' : emptyLabel) }}</p>
    <p v-if="selectionError" role="alert">{{ selectionError }}</p>
    <ion-button fill="outline" type="button" :disabled="disabled" @click="togglePicker">
      {{ open ? 'Cerrar selector de obras' : 'Elegir obra' }}
    </ion-button>
    <ion-button v-if="allowClear && modelValue" fill="clear" type="button" @click="select('')">
      Todas las obras
    </ion-button>

    <div v-if="open">
      <ion-searchbar
        :value="search"
        placeholder="Buscar obra por título"
        aria-label="Buscar obra por título"
        :debounce="300"
        @ionInput="searchWorks"
      />
      <p v-if="loading" role="status">Cargando obras…</p>
      <p v-else-if="searchError" role="alert">
        {{ searchError }}
        <ion-button type="button" fill="clear" @click="loadWorks(failedPage)">Reintentar obras</ion-button>
      </p>
      <p v-else-if="!works.length">No se encontraron obras.</p>
      <ion-list v-if="works.length">
        <ion-item v-for="work in works" :key="work.id" button :disabled="disabled" @click="select(work.id)">
          <ion-label class="ion-text-wrap">{{ work.title }}</ion-label>
        </ion-item>
      </ion-list>
      <ion-button
        v-if="hasMore && !searchError"
        fill="clear"
        type="button"
        :disabled="loading"
        @click="loadWorks(page + 1)"
      >
        Cargar más obras
      </ion-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { IonButton, IonItem, IonLabel, IonList, IonSearchbar } from '@ionic/vue';
import type { SearchbarCustomEvent } from '@ionic/vue';
import { isAxiosError } from 'axios';
import { ref, watch } from 'vue';

import { workService } from '@/services/workService';
import type { Work } from '@/types/models';

withDefaults(defineProps<{ allowClear?: boolean; disabled?: boolean; emptyLabel?: string }>(), {
  emptyLabel: 'Selecciona una obra.',
});
const modelValue = defineModel<string>({ required: true });
const open = ref(false);
const search = ref('');
const works = ref<Work[]>([]);
const page = ref(0);
const loading = ref(false);
const hasMore = ref(false);
const searchError = ref('');
const failedPage = ref(1);
const selectedTitle = ref('');
const selectionError = ref('');
let request = 0;

watch(
  modelValue,
  async (id, _, onCleanup) => {
    let active = true;
    onCleanup(() => {
      active = false;
    });
    selectionError.value = '';
    selectedTitle.value = works.value.find((work) => work.id === id)?.title ?? '';
    if (!id || selectedTitle.value) return;

    try {
      const work = await workService.getWorkById(id);
      if (active) selectedTitle.value = work.title;
    } catch (error) {
      if (!active) return;
      selectionError.value =
        isAxiosError(error) && error.response?.status === 404
          ? 'La obra seleccionada ya no existe. Puedes elegir otra.'
          : 'No se pudo consultar la obra seleccionada.';
    }
  },
  { immediate: true },
);

function select(id: string): void {
  modelValue.value = id;
  open.value = false;
}

function togglePicker(): void {
  open.value = !open.value;
  if (open.value && !page.value && !loading.value) void loadWorks(1);
}

function searchWorks(event: SearchbarCustomEvent): void {
  const title = event.detail.value?.trim() ?? '';
  if (title === search.value) return;
  search.value = title;
  works.value = [];
  page.value = 0;
  hasMore.value = false;
  void loadWorks(1);
}

async function loadWorks(nextPage: number): Promise<void> {
  const current = ++request;
  loading.value = true;
  searchError.value = '';
  try {
    const result = await workService.getWorks({ title: search.value, page: nextPage, limit: 6 });
    if (current !== request) return;
    const entries = nextPage === 1 ? result.works : [...works.value, ...result.works];
    works.value = [...new Map(entries.map((work) => [work.id, work])).values()];
    page.value = result.pagination.page;
    hasMore.value = page.value < result.pagination.totalPages;
  } catch {
    if (current !== request) return;
    searchError.value = 'No se pudieron cargar las obras.';
    failedPage.value = nextPage;
  } finally {
    if (current === request) loading.value = false;
  }
}
</script>

<style scoped>
.work-picker p {
  margin-block: 0.4rem;
  overflow-wrap: anywhere;
}

ion-searchbar {
  padding-inline: 0;
}
</style>
