<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button :default-href="listPath" /></ion-buttons>
        <ion-title>Crear debate</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <form class="debate-form ion-padding" novalidate @submit.prevent="submit">
        <p v-if="submissionError" role="alert">{{ submissionError }}</p>

        <debate-work-picker v-model="workId" :disabled="store.saving" />
        <p v-if="submitted && !workId" role="alert">Selecciona la obra asociada.</p>

        <ion-input
          v-model="title"
          label="Título"
          label-placement="stacked"
          :maxlength="255"
          :disabled="store.saving"
          :aria-invalid="submitted && !validTitle"
          :aria-describedby="submitted && !validTitle ? 'debate-title-error' : undefined"
          required
        />
        <p v-if="submitted && !validTitle" id="debate-title-error" role="alert">
          El título debe tener al menos tres caracteres.
        </p>

        <ion-textarea
          v-model="description"
          label="Descripción"
          label-placement="stacked"
          :disabled="store.saving"
          :aria-invalid="submitted && !validDescription"
          :aria-describedby="submitted && !validDescription ? 'debate-description-error' : undefined"
          :rows="4"
          required
        />
        <p v-if="submitted && !validDescription" id="debate-description-error" role="alert">
          La descripción debe tener al menos cinco caracteres.
        </p>

        <ion-button type="submit" :disabled="store.saving">
          <ion-spinner v-if="store.saving" slot="start" aria-hidden="true" />
          {{ store.saving ? 'Creando debate…' : 'Publicar debate' }}
        </ion-button>
      </form>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonPage,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  toastController,
} from '@ionic/vue';
import { isAxiosError } from 'axios';
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import DebateWorkPicker from '@/components/DebateWorkPicker.vue';
import { usePwaUpdateGuard } from '@/pwa/updateGuard';
import { useAuthStore } from '@/stores/auth';
import { useDebatesStore } from '@/stores/debates';
import type { ApiErrorResponse } from '@/types/models';

const props = defineProps<{ initialWorkId?: string }>();
const router = useRouter();
const auth = useAuthStore();
const store = useDebatesStore();
const workId = ref(props.initialWorkId ?? '');
const title = ref('');
const description = ref('');
const submitted = ref(false);
const submissionError = ref('');
const validTitle = computed(() => title.value.trim().length >= 3);
const validDescription = computed(() => description.value.trim().length >= 5);
usePwaUpdateGuard(
  () => store.saving || Boolean(title.value || description.value || workId.value !== (props.initialWorkId ?? '')),
);
const listPath = computed(
  () =>
    router.resolve({ name: 'Debates', query: props.initialWorkId ? { work_id: props.initialWorkId } : {} }).fullPath,
);

watch(
  () => props.initialWorkId,
  (id) => {
    workId.value = id ?? '';
  },
);

async function submit(): Promise<void> {
  if (store.saving) return;
  submitted.value = true;
  submissionError.value = '';
  if (!auth.isAuthenticated) {
    submissionError.value = 'Vuelve a iniciar sesión para publicar el debate.';
    return;
  }
  if (!workId.value || !validTitle.value || !validDescription.value) return;

  const origin = router.currentRoute.value;
  let debate;
  try {
    debate = await store.createDebate(workId.value, {
      title: title.value.trim(),
      description: description.value.trim(),
    });
  } catch (error) {
    if (isAxiosError<ApiErrorResponse>(error)) {
      if (error.response?.status === 401) {
        submissionError.value = 'Tu sesión ha caducado. Vuelve a iniciar sesión para publicar el debate.';
      } else if (error.response?.status === 404) {
        submissionError.value = 'La obra seleccionada ya no existe. Elige otra para publicar el debate.';
      } else {
        submissionError.value = error.response?.data?.message || 'No se pudo crear el debate. Inténtalo de nuevo.';
      }
    } else {
      submissionError.value = 'No se pudo crear el debate. Inténtalo de nuevo.';
    }
    return;
  }
  if (!debate) return;

  if (router.currentRoute.value === origin) {
    await router.replace({ name: 'DebateDetail', params: { id: debate.id }, query: origin.query });
  }
  const toast = await toastController.create({
    message: 'Debate creado correctamente.',
    duration: 2500,
    color: 'success',
  });
  await toast.present();
}
</script>

<style scoped>
.debate-form {
  display: grid;
  gap: 0.75rem;
  max-width: 44rem;
  margin-inline: auto;
}

[role='alert'] {
  margin: 0;
  color: var(--ion-color-danger);
}
</style>
