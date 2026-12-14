import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router';
import { useSessionStore } from '@/stores/session.store';

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/features/auth/components/LoginView.vue'),
  },
  {
    path: '/',
    name: 'workspace',
    component: () => import('@/app/WorkspaceView.vue'),
    meta: { requiresAuth: true },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

/** Hash-History, damit die Routen auch im `file://`-Kontext (Electron) funktionieren. */
export const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

// Schützt den Arbeitsbereich: ohne Anmeldung geht es zurück zum Login.
router.beforeEach((to) => {
  const session = useSessionStore();
  if (to.meta.requiresAuth === true && !session.isAuthenticated) {
    return { name: 'login' };
  }
  if (to.name === 'login' && session.isAuthenticated) {
    return { name: 'workspace' };
  }
  return true;
});
