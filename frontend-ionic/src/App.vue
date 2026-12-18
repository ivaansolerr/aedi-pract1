<template>
  <ion-app>
    <ion-router-outlet />
    <component :is="pwaStatus" v-if="pwaStatus" />
  </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import { defineAsyncComponent } from 'vue';

const pwaStatus = import.meta.env.PROD ? defineAsyncComponent(() => import('@/components/PwaStatus.vue')) : null;
</script>
