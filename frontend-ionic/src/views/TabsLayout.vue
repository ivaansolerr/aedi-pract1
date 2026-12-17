<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="home" href="/tabs/home">
          <ion-icon aria-hidden="true" :icon="homeOutline" />
          <ion-label>Inicio</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="works" href="/tabs/works">
          <ion-icon aria-hidden="true" :icon="libraryOutline" />
          <ion-label>Obras</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="debates" href="/tabs/debates">
          <ion-icon aria-hidden="true" :icon="chatbubblesOutline" />
          <ion-label>Debates</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="account" href="/tabs/account">
          <ion-icon aria-hidden="true" :icon="personCircleOutline" />
          <ion-label>Cuenta</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonIcon, IonLabel, IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue';
import { chatbubblesOutline, homeOutline, libraryOutline, personCircleOutline } from 'ionicons/icons';
</script>
