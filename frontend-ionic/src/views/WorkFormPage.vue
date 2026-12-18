<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button :default-href="fallbackPath" />
        </ion-buttons>
        <ion-title>{{ isEditing ? 'Editar obra' : 'Nueva obra' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div v-if="loadingWork" class="form ion-padding" role="status">
        <ion-spinner aria-hidden="true" />
        <p>Cargando obra…</p>
      </div>
      <div v-else-if="loadError" class="form ion-padding" role="alert">
        <p>{{ loadError }}</p>
        <ion-button v-if="loadError === WORK_NOT_FOUND" router-link="/tabs/works">Volver al catálogo</ion-button>
        <ion-button v-else @click="loadWorkForEdit">Reintentar</ion-button>
      </div>
      <form v-else novalidate @submit.prevent="handleSubmit" class="form ion-padding" data-testid="work-form">
        <div v-if="saveError" class="save-error" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>{{ saveError }}</span>
        </div>

        <div class="field">
          <ion-input
            label="Título"
            label-placement="stacked"
            :disabled="saving"
            v-model="form.title"
            :counter="true"
            :maxlength="200"
            :minlength="2"
            required
            aria-describedby="title-error"
            autocomplete="off"
          />
          <ion-note id="title-error" color="danger" v-if="errors.title" data-testid="title-error">{{
            errors.title
          }}</ion-note>
        </div>

        <div class="field">
          <ion-select
            label="Tipo"
            label-placement="stacked"
            :disabled="saving"
            v-model="form.type"
            required
            aria-describedby="type-error"
          >
            <ion-select-option value="movie">Película</ion-select-option>
            <ion-select-option value="series">Serie</ion-select-option>
            <ion-select-option value="book">Libro</ion-select-option>
          </ion-select>
          <ion-note id="type-error" color="danger" v-if="errors.type" data-testid="type-error">{{
            errors.type
          }}</ion-note>
        </div>

        <div class="field">
          <ion-input
            label="Género"
            label-placement="stacked"
            :disabled="saving"
            v-model="form.genre"
            required
            aria-describedby="genre-error"
            autocomplete="off"
          />
          <ion-note id="genre-error" color="danger" v-if="errors.genre" data-testid="genre-error">{{
            errors.genre
          }}</ion-note>
        </div>

        <div class="field">
          <ion-input
            label="Año de lanzamiento"
            label-placement="stacked"
            :disabled="saving"
            v-model="form.release_year"
            type="number"
            inputmode="numeric"
            min="1800"
            max="2100"
            step="1"
            required
            aria-describedby="year-error"
          />
          <ion-note id="year-error" color="danger" v-if="errors.release_year" data-testid="release_year-error">{{
            errors.release_year
          }}</ion-note>
        </div>

        <div class="field">
          <ion-input
            :label="durationLabel"
            label-placement="stacked"
            :disabled="saving"
            v-model="form.duration"
            :placeholder="durationPlaceholder"
            required
            aria-describedby="duration-error"
            autocomplete="off"
          />
          <ion-note id="duration-error" color="danger" v-if="errors.duration" data-testid="duration-error">{{
            errors.duration
          }}</ion-note>
        </div>

        <div class="field">
          <ion-textarea
            label="Sinopsis"
            label-placement="stacked"
            :disabled="saving"
            v-model="form.synopsis"
            :rows="4"
            :counter="true"
            :maxlength="5000"
            :minlength="10"
            required
            aria-describedby="synopsis-error synopsis-hint"
          />
          <ion-note id="synopsis-error" color="danger" v-if="errors.synopsis" data-testid="synopsis-error">{{
            errors.synopsis
          }}</ion-note>
          <ion-note id="synopsis-hint" color="medium">Mínimo 10 caracteres</ion-note>
        </div>

        <div class="form-actions">
          <ion-button type="button" fill="outline" @click="cancel" :disabled="saving" class="cancel-btn">
            Cancelar
          </ion-button>
          <ion-button type="submit" :disabled="saving" class="save-btn" data-testid="submit-work-button">
            <ion-spinner v-if="saving" slot="start" aria-hidden="true" />
            {{ saving ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Crear obra' }}
          </ion-button>
        </div>
      </form>
    </ion-content>

    <ion-toast
      :is-open="showToast"
      :message="toastMessage"
      :duration="2500"
      :position="'bottom'"
      :color="toastColor"
      @didDismiss="onToastDismiss"
    />
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBackButton,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonNote,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonToast,
  IonSpinner,
} from '@ionic/vue';
import { onIonViewWillEnter } from '@ionic/vue';
import { alertCircleOutline } from 'ionicons/icons';
import { computed, ref, watch } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRouter } from 'vue-router';

import { usePwaUpdateGuard } from '@/pwa/updateGuard';
import { useWorksStore, WORK_NOT_FOUND } from '@/stores/works';
import type { CreateWorkData } from '@/types/models';

const props = defineProps<{ id?: string }>();
const router = useRouter();
const store = useWorksStore();
const durationPlaceholders: Record<string, string> = {
  movie: 'ej. 120 min',
  series: 'ej. 8 temporadas',
  book: 'ej. 300 páginas',
};

const isEditing = computed(() => Boolean(props.id));
const fallbackPath = computed(() => (props.id ? `/tabs/works/${props.id}` : '/tabs/works'));
const emptyForm = {
  title: '',
  type: '',
  genre: '',
  release_year: '',
  duration: '',
  synopsis: '',
};
const form = ref<{ [Field in keyof typeof emptyForm]: string }>({ ...emptyForm });
const initialForm = ref(JSON.stringify(emptyForm));
const hasUnsavedChanges = computed(() => JSON.stringify(form.value) !== initialForm.value);
const loadingWork = ref(isEditing.value);
const loadError = ref<string | null>(null);
const submitted = ref(false);
const errors = ref<Record<string, string>>({});
const saving = computed(() => store.saving);
usePwaUpdateGuard(() => saving.value || hasUnsavedChanges.value);
const saveError = computed(() => store.saveError);
const showToast = ref(false);
const toastMessage = ref('');
const toastColor = ref<'success' | 'danger'>('success');

const durationLabel = computed(() => {
  if (form.value.type === 'movie') return 'Duración';
  if (form.value.type === 'series') return 'Extensión (temporadas)';
  if (form.value.type === 'book') return 'Extensión (páginas)';
  return 'Duración / Extensión';
});

const durationPlaceholder = computed(() => durationPlaceholders[form.value.type] ?? '');

function validateField(name: string, value: unknown): string | null {
  switch (name) {
    case 'title':
      if (!value || String(value).trim().length < 2) return 'El título debe tener al menos 2 caracteres.';
      break;
    case 'type':
      if (typeof value !== 'string' || !Object.hasOwn(durationPlaceholders, value)) {
        return 'Selecciona un tipo de obra.';
      }
      break;
    case 'genre':
      if (!value || String(value).trim().length === 0) return 'El género es obligatorio.';
      break;
    case 'release_year': {
      if (value === '' || value == null) return 'El año es obligatorio.';
      const year = Number(value);
      if (!Number.isInteger(year) || year < 1800 || year > 2100) {
        return 'El año debe ser un número entero entre 1800 y 2100.';
      }
      break;
    }
    case 'duration':
      if (!value || String(value).trim().length === 0) return 'La duración/extensión es obligatoria.';
      break;
    case 'synopsis':
      if (!value || String(value).trim().length < 10) return 'La sinopsis debe tener al menos 10 caracteres.';
      break;
  }
  return null;
}

function validateAll(): boolean {
  const newErrors: Record<string, string> = {};
  for (const key of ['title', 'type', 'genre', 'release_year', 'duration', 'synopsis'] as const) {
    const error = validateField(key, form.value[key]);
    if (error) newErrors[key] = error;
  }
  errors.value = newErrors;
  return Object.keys(newErrors).length === 0;
}

watch(
  form,
  () => {
    store.clearSaveError();
    if (submitted.value) validateAll();
  },
  { deep: true },
);

async function loadWorkForEdit(): Promise<void> {
  const id = props.id;
  if (!id) return;
  loadingWork.value = true;
  loadError.value = null;
  await store.fetchWorkById(id);
  const work = store.currentWork;
  if (work?.id === id) {
    form.value = {
      title: work.title,
      type: work.type,
      genre: work.genre,
      release_year: String(work.release_year),
      duration: String(work.duration),
      synopsis: work.synopsis,
    };
    initialForm.value = JSON.stringify(form.value);
  } else {
    loadError.value = store.errorDetail ?? 'No se pudo cargar la obra. Inténtalo de nuevo.';
  }
  loadingWork.value = false;
}

async function handleSubmit(): Promise<void> {
  if (saving.value || loadingWork.value || loadError.value) return;
  submitted.value = true;
  if (!validateAll()) return;

  const values = form.value;
  const payload: CreateWorkData = {
    title: values.title.trim(),
    type: values.type,
    genre: values.genre.trim(),
    release_year: Number(values.release_year),
    duration: values.duration.trim(),
    synopsis: values.synopsis.trim(),
  };

  const id = props.id;
  const result = id ? await store.updateWork(id, payload) : await store.createWork(payload);
  if (!result) {
    toastMessage.value = saveError.value || 'Error al guardar la obra.';
    toastColor.value = 'danger';
    showToast.value = true;
    return;
  }

  initialForm.value = JSON.stringify(form.value);
  toastMessage.value = id ? 'Obra actualizada correctamente.' : 'Obra creada correctamente.';
  toastColor.value = 'success';
  showToast.value = true;

  const detail = { name: 'WorkDetail', params: { id: result.id } };
  if (router.options.history.state.back === router.resolve(detail).fullPath) {
    router.back();
  } else {
    await router.replace(detail);
  }
}

function cancel(): void {
  if (router.options.history.state.back) {
    router.back();
  } else {
    void router.replace(fallbackPath.value);
  }
}

function onToastDismiss(): void {
  showToast.value = false;
}

function confirmLeave(): boolean {
  if (saving.value) return false;
  return !hasUnsavedChanges.value || window.confirm('Tienes cambios sin guardar. ¿Seguro que quieres salir?');
}

onIonViewWillEnter(() => {
  submitted.value = false;
  errors.value = {};
  store.clearSaveError();
  if (props.id) return loadWorkForEdit();

  form.value = { ...emptyForm };
  initialForm.value = JSON.stringify(form.value);
});

onBeforeRouteLeave(confirmLeave);
onBeforeRouteUpdate(confirmLeave);
</script>

<style scoped>
.form {
  max-width: 44rem;
  margin: 0 auto;
}

.field {
  margin-bottom: 0.75rem;
}

.field ion-note {
  display: block;
  margin-top: 0.25rem;
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: flex-end;
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--ion-color-step-150, #e0e0e0);
}

.cancel-btn,
.save-btn {
  min-width: 10rem;
}

.save-error {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  border-radius: 0.5rem;
  background: rgba(var(--ion-color-danger-rgb), 0.1);
  color: var(--ion-text-color);
  font-size: 0.9rem;
}
</style>
