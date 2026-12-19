import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import { useAuthStore } from '@/stores/auth';
import AccountPage from '@/views/AccountPage.vue';
import DebateDetailPage from '@/views/DebateDetailPage.vue';
import DebateFormPage from '@/views/DebateFormPage.vue';
import DebatesPage from '@/views/DebatesPage.vue';
import HomePage from '@/views/HomePage.vue';
import LoginPage from '@/views/LoginPage.vue';
import PrivateSessionPage from '@/views/PrivateSessionPage.vue';
import TabsLayout from '@/views/TabsLayout.vue';
import WorkDetailPage from '@/views/WorkDetailPage.vue';
import WorkFormPage from '@/views/WorkFormPage.vue';
import WorksPage from '@/views/WorksPage.vue';

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: () => (useAuthStore().isAuthenticated ? { name: 'Home' } : { name: 'Login' }),
  },
  {
    path: '/login',
    name: 'Login',
    component: LoginPage,
    meta: { guestOnly: true },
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
        name: 'Works',
        component: WorksPage,
      },
      {
        path: 'works/new',
        name: 'WorkCreate',
        component: WorkFormPage,
        meta: { requiresAuth: true },
      },
      {
        path: 'works/:id',
        name: 'WorkDetail',
        component: WorkDetailPage,
        props: true,
      },
      {
        path: 'works/:id/edit',
        name: 'WorkEdit',
        component: WorkFormPage,
        props: true,
        meta: { requiresAuth: true },
      },
      {
        path: 'debates',
        name: 'Debates',
        component: DebatesPage,
      },
      {
        path: 'debates/new',
        name: 'DebateCreate',
        component: DebateFormPage,
        props: (route) => ({ initialWorkId: typeof route.query.work_id === 'string' ? route.query.work_id : '' }),
        meta: { requiresAuth: true },
      },
      {
        path: 'debates/:id',
        name: 'DebateDetail',
        component: DebateDetailPage,
        props: true,
      },
      {
        path: 'account',
        name: 'Account',
        component: AccountPage,
      },
      {
        path: 'account/session',
        name: 'PrivateSession',
        component: PrivateSessionPage,
        meta: { requiresAuth: true },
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

router.beforeEach((to) => {
  const authStore = useAuthStore();

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return {
      path: '/login',
      query: { redirect: to.fullPath },
      replace: true,
    };
  }

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return {
      path: '/tabs/account',
      replace: true,
    };
  }

  return true;
});

export default router;
