/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: { url: string; revision: string | null }[] };

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
clientsClaim();
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('index.html'), {
    denylist: [/^\/(?:api|health)(?:\/|\?|$)/, /\.[^/]+(?:\?.*)?$/],
  }),
);

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});

function debateUrl(id: unknown): URL | undefined {
  if (typeof id !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) return;
  return new URL(`/tabs/debates/${id}`, self.location.origin);
}

self.addEventListener('push', (event) => {
  let payload;
  try {
    payload = event.data?.json();
  } catch {
    return;
  }
  if (!debateUrl(payload?.debateId)) return;
  event.waitUntil(
    self.registration.showNotification('Debates de Ficción', {
      body: 'Hay un comentario nuevo en un debate que sigues.',
      icon: '/icons/debates-192.png',
      data: { debateId: payload.debateId },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = debateUrl(event.notification.data?.debateId);
  if (!url) return;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = windows.find((client) => client.url === url.href);
      if (existing) {
        await existing.focus().catch(() => undefined);
        return;
      }
      const sameOrigin = windows.find((client) => new URL(client.url).origin === url.origin);
      if (sameOrigin) {
        try {
          const navigated = await sameOrigin.navigate(url.href);
          if (navigated) {
            await navigated.focus().catch(() => undefined);
            return;
          }
        } catch {
          // A window can disappear while the notification is being opened.
        }
      }
      await self.clients.openWindow(url.href);
    })(),
  );
});
