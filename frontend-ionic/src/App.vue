<template>
  <ion-app>
    <ion-router-outlet />
    <component :is="pwaStatus" v-if="pwaStatus" />
  </ion-app>
</template>

<script setup lang="ts">
import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { IonApp, IonRouterOutlet, useBackButton } from '@ionic/vue';
import { defineAsyncComponent } from 'vue';

const pwaStatus =
  import.meta.env.PROD && import.meta.env.MODE !== 'android' && !Capacitor.isNativePlatform()
    ? defineAsyncComponent(() => import('@/components/PwaStatus.vue'))
    : null;

if (Capacitor.getPlatform() === 'android') {
  useBackButton(-1, () => {
    if (!window.history.state?.back) void NativeApp.exitApp();
  });
  // Capacitor forwards the document backbutton event to Ionic when a listener is registered.
  void NativeApp.addListener('backButton', () => undefined);
}
</script>
