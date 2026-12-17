import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import AccountPlaceholderPage from '@/views/AccountPlaceholderPage.vue';
import HomePage from '@/views/HomePage.vue';
import TabsLayout from '@/views/TabsLayout.vue';
import WorksPlaceholderPage from '@/views/WorksPlaceholderPage.vue';

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/tabs/home',
  },
  {
    path: '/tabs/',
    component: TabsLayout,
    children: [
      {
        path: '',
        redirect: '/tabs/home',
      },
      {
        path: 'home',
        name: 'Home',
        component: HomePage,
      },
      {
        path: 'works',
        name: 'WorksPlaceholder',
        component: WorksPlaceholderPage,
      },
      {
        path: 'account',
        name: 'AccountPlaceholder',
        component: AccountPlaceholderPage,
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/tabs/home',
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router;
