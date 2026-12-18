<template>
  <ion-toast
    :is-open="showConnection"
    :message="offline ? 'Sin conexión.' : 'No se puede conectar con el servidor.'"
    :buttons="connectionButtons"
    position="top"
    color="warning"
  />
  <ion-toast
    :is-open="needRefresh && !deferred && !showConnection"
    :message="updateMessage"
    :buttons="updateButtons"
    @didDismiss="dismissUpdate"
    position="top"
  />
</template>

<script setup lang="ts">
import { IonToast } from '@ionic/vue';
import { useRegisterSW } from 'virtual:pwa-register/vue';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';

import { canApplyPwaUpdate } from '@/pwa/updateGuard';
import { apiUnavailable } from '@/services/api';
import { checkHealth } from '@/services/healthService';
import { useAuthStore } from '@/stores/auth';

const { needRefresh, updateServiceWorker } = useRegisterSW({ onNeedReload: reloadAfterUpdate });
const auth = useAuthStore();
const offline = ref(!navigator.onLine);
const deferred = ref(false);
const updateMessage = ref('Hay una nueva versión de Debates de Ficción.');
const showConnection = computed(() => offline.value || apiUnavailable.value);
let reconnecting = false;
let updateRequested = false;

async function reconnect(): Promise<void> {
  if (offline.value || reconnecting) return;
  reconnecting = true;
  try {
    const status = await checkHealth();
    if (status.available && auth.sessionPending) await auth.fetchCurrentUser().catch(() => undefined);
  } finally {
    reconnecting = false;
  }
}

function onOnline(): void {
  offline.value = false;
  void reconnect();
}
function onOffline(): void {
  offline.value = true;
}
function reloadAfterUpdate(): void {
  if (!updateRequested) return;
  updateRequested = false;
  window.location.reload();
}
onMounted(() => {
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  navigator.serviceWorker?.addEventListener('controllerchange', reloadAfterUpdate);
});
onUnmounted(() => {
  window.removeEventListener('online', onOnline);
  window.removeEventListener('offline', onOffline);
  navigator.serviceWorker?.removeEventListener('controllerchange', reloadAfterUpdate);
});

watch(needRefresh, () => {
  deferred.value = false;
});
const connectionButtons = [
  {
    text: 'Reintentar conexión',
    handler: () => {
      void reconnect();
      return false;
    },
  },
];
const updateButtons = [
  { text: 'Más tarde', role: 'cancel' },
  {
    text: 'Actualizar',
    handler: () => {
      if (!canApplyPwaUpdate()) {
        updateMessage.value = 'Guarda o descarta los cambios del formulario antes de actualizar.';
        return false;
      }
      updateRequested = true;
      void updateServiceWorker(true);
      return false;
    },
  },
];

function dismissUpdate(event: CustomEvent<{ role?: string }>): void {
  if (event.detail.role === 'cancel') deferred.value = true;
}
</script>
