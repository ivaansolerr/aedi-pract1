<template>
  <ion-button fill="outline" :disabled="busy" @click="share">
    <ion-icon slot="start" :icon="shareSocialOutline" aria-hidden="true" />
    Compartir
  </ion-button>
</template>

<script setup lang="ts">
import { IonButton, IonIcon, toastController } from '@ionic/vue';
import { shareSocialOutline } from 'ionicons/icons';
import { ref } from 'vue';

import { shareResource } from '@/services/shareService';
import type { ResourceShareContent } from '@/services/shareService';

const props = defineProps<{ content: ResourceShareContent }>();
const busy = ref(false);

async function share(): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  try {
    const outcome = await shareResource(props.content);
    if (outcome === 'shared' || outcome === 'cancelled') return;

    const message = {
      copied: 'Contenido copiado al portapapeles.',
      unavailable: 'Compartir no está disponible en este dispositivo.',
      failed: 'No se pudo completar la acción. Inténtalo de nuevo.',
    }[outcome];
    const toast = await toastController.create({ message, duration: 2500 });
    await toast.present();
  } finally {
    busy.value = false;
  }
}
</script>
