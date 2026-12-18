<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button :default-href="listPath" /></ion-buttons>
        <ion-title>Detalle del debate</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="detail ion-padding">
        <p v-if="deleting || loading" role="status">
          <ion-spinner aria-hidden="true" /> {{ deleting ? 'Eliminando debate…' : 'Cargando debate…' }}
        </p>

        <div v-else-if="error" role="alert">
          <p>{{ error }}</p>
          <ion-button v-if="error === DEBATE_NOT_FOUND" :router-link="listPath">Volver a debates</ion-button>
          <ion-button v-else fill="outline" @click="load">Reintentar</ion-button>
        </div>

        <template v-else-if="debate">
          <ion-card>
            <ion-card-header
              ><ion-card-title>{{ debate.title }}</ion-card-title></ion-card-header
            >
            <ion-card-content>
              <p class="description">{{ debate.description }}</p>
              <debate-facts :debate="debate" />
            </ion-card-content>
          </ion-card>
          <share-resource-button :content="debateShareContent(debate)" />

          <ion-button fill="outline" :router-link="{ name: 'WorkDetail', params: { id: debate.work_id } }">
            Ver obra
          </ion-button>
          <ion-button
            v-if="canDelete"
            color="danger"
            fill="outline"
            :disabled="Boolean(store.deletingId)"
            @click="confirmOpen = true"
          >
            Eliminar debate
          </ion-button>
          <p v-if="deleteError" role="alert">{{ deleteError }}</p>
          <debate-discussion :key="`${debate.id}:${auth.user?.id ?? auth.token ?? 'guest'}`" :debate="debate" />
        </template>
      </div>
    </ion-content>

    <ion-alert
      :is-open="confirmOpen"
      header="¿Eliminar debate?"
      :sub-header="debate?.title"
      message="La eliminación es irreversible. También se eliminarán sus comentarios y demás recursos asociados."
      :buttons="confirmButtons"
      @didDismiss="handleConfirmation"
    />
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonAlert,
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
  toastController,
} from '@ionic/vue';
import { isAxiosError } from 'axios';
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import DebateDiscussion from '@/components/DebateDiscussion.vue';
import DebateFacts from '@/components/DebateFacts.vue';
import ShareResourceButton from '@/components/ShareResourceButton.vue';
import { debateShareContent } from '@/services/shareService';
import { useAuthStore } from '@/stores/auth';
import { DEBATE_NOT_FOUND, useDebatesStore } from '@/stores/debates';

const props = defineProps<{ id: string }>();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const store = useDebatesStore();
const debate = computed(() => (store.detailId === props.id ? store.detail : null));
const loading = computed(() => store.detailId === props.id && store.loadingDetail);
const error = computed(() => (store.detailId === props.id ? store.detailError : ''));
const deleting = computed(() => store.deletingId === props.id);
const canDelete = computed(
  () => auth.isAuthenticated && Boolean(debate.value && debate.value.user_id === auth.user?.id),
);
const confirmOpen = ref(false);
const deleteError = ref('');
const listPath = computed(() => router.resolve({ name: 'Debates', query: route.query }).fullPath);
const confirmButtons = [
  { text: 'Cancelar', role: 'cancel' },
  { text: 'Eliminar', role: 'confirm', cssClass: 'delete-confirm' },
];

function load(): Promise<void> {
  if (store.detailId === props.id && store.loadingDetail) return Promise.resolve();
  deleteError.value = '';
  return store.fetchDetail(props.id);
}

onIonViewWillEnter(load);
watch(
  () => props.id,
  () => {
    void load();
  },
);

async function handleConfirmation(event: CustomEvent<{ role?: string }>): Promise<void> {
  confirmOpen.value = false;
  if (event.detail.role !== 'confirm' || !canDelete.value || store.deletingId) return;

  const id = props.id;
  const destination = listPath.value;
  deleteError.value = '';
  let result;
  try {
    result = await store.deleteDebate(id);
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status === 401) {
      deleteError.value = 'Tu sesión ha caducado. Vuelve a iniciar sesión.';
    } else if (status === 403) {
      deleteError.value = 'Solo el autor puede eliminar este debate.';
    } else {
      deleteError.value = 'No se pudo eliminar el debate. Inténtalo de nuevo.';
    }
    return;
  }
  if (!result) return;

  const current = router.currentRoute.value;
  if (current.name === 'DebateDetail' && current.params.id === id) {
    if (router.options.history.state.back === destination) router.back();
    else await router.replace(destination);
  }
  const toast = await toastController.create({
    message: result === 'deleted' ? 'Debate eliminado correctamente.' : DEBATE_NOT_FOUND,
    duration: 2500,
    color: result === 'deleted' ? 'success' : 'warning',
  });
  await toast.present();
}
</script>

<style scoped>
.detail {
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
