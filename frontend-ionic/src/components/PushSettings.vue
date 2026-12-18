<template>
  <section class="push-settings">
    <h2>Notificaciones push</h2>
    <p role="status">{{ status }}</p>
    <ion-button v-if="publicKey && (active || permitted)" fill="outline" :disabled="busy" @click="change">
      {{ active ? 'Desactivar notificaciones push' : 'Activar notificaciones push' }}
    </ion-button>
    <ion-button v-if="retry" fill="outline" :disabled="busy" @click="refresh">Consultar de nuevo</ion-button>
  </section>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed, onMounted, onUnmounted, ref } from 'vue';

import { activatePush, deactivatePush, inspectPush, supportsPush } from '@/services/pushService';

const props = defineProps<{ token: string }>();
const supported = supportsPush();
const publicKey = ref<string | null>(null);
const active = ref(false);
const busy = ref(false);
const retry = ref(false);
const permitted = ref(supported && Notification.permission !== 'denied');
const message = ref('');
const status = computed(() => {
  if (message.value) return message.value;
  if (!supported) return 'Las notificaciones push no están disponibles en este entorno.';
  if (!permitted.value) return 'El navegador ha denegado el permiso de notificaciones.';
  if (busy.value) return 'Comprobando las notificaciones push…';
  if (!publicKey.value) return 'Las notificaciones push no están configuradas.';
  return active.value ? 'Activadas en este navegador.' : 'Desactivadas en este navegador.';
});

onMounted(() => {
  if (!supported) return;
  void refresh();
  window.addEventListener('focus', refresh);
});
onUnmounted(() => {
  if (supported) window.removeEventListener('focus', refresh);
});

async function refresh(): Promise<void> {
  if (!supported || busy.value) return;
  busy.value = true;
  permitted.value = Notification.permission !== 'denied';
  try {
    const state = await inspectPush();
    publicKey.value = state.publicKey;
    active.value = state.active;
    message.value = '';
    retry.value = false;
  } catch {
    message.value = 'No se pudo consultar el estado de las notificaciones push.';
    retry.value = true;
  } finally {
    busy.value = false;
  }
}

async function change(): Promise<void> {
  if (!publicKey.value || busy.value) return;
  busy.value = true;
  message.value = '';
  try {
    if (active.value) {
      await deactivatePush(props.token);
      active.value = false;
    } else {
      active.value = await activatePush(publicKey.value, props.token);
      permitted.value = Notification.permission !== 'denied';
      if (!active.value && permitted.value) message.value = 'Las notificaciones push siguen desactivadas.';
    }
  } catch {
    message.value = 'No se pudo confirmar el cambio de notificaciones push.';
    retry.value = true;
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.push-settings {
  margin-block: 1rem;
}
</style>
