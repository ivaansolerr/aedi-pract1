import { Capacitor } from '@capacitor/core';
import axios from 'axios';

import api, { AUTH_TOKEN_KEY, getApiBaseUrl } from '@/services/api';

export function supportsPush(): boolean {
  return (
    !Capacitor.isNativePlatform() &&
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function inspectPush(): Promise<{ publicKey: string | null; active: boolean }> {
  if (!supportsPush()) return { publicKey: null, active: false };
  const [{ data }, registration] = await Promise.all([
    api.get<{ publicKey: string | null }>('/push/config'),
    navigator.serviceWorker.getRegistration(),
  ]);
  const subscription = await registration?.pushManager.getSubscription();
  const active = Boolean(
    data.publicKey &&
    subscription &&
    hasApplicationKey(subscription, applicationKey(data.publicKey)) &&
    (await api.post<{ active: boolean }>('/push/subscription/status', { endpoint: subscription.endpoint })).data.active,
  );
  return { publicKey: data.publicKey, active };
}

function applicationKey(publicKey: string): Uint8Array<ArrayBuffer> {
  const padded = publicKey.padEnd(Math.ceil(publicKey.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded.replace(/-/g, '+').replace(/_/g, '/')), (character) => character.charCodeAt(0));
}

function hasApplicationKey(subscription: PushSubscription, key: Uint8Array): boolean {
  const registeredKey = subscription.options.applicationServerKey;
  if (!registeredKey) return true;
  const bytes = new Uint8Array(registeredKey);
  return bytes.length === key.length && bytes.every((byte, index) => byte === key[index]);
}

function headers(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

let pendingActivation: Promise<boolean> | undefined;
let pendingDeactivation: Promise<void> | undefined;

export function activatePush(publicKey: string, token: string): Promise<boolean> {
  if (!supportsPush() || Notification.permission === 'denied') return Promise.resolve(false);
  if (pendingActivation) return pendingActivation;
  const permission =
    Notification.permission === 'default' ? Notification.requestPermission() : Promise.resolve(Notification.permission);
  pendingActivation = enablePush(publicKey, token, permission, pendingDeactivation).finally(() => {
    pendingActivation = undefined;
  });
  return pendingActivation;
}

async function enablePush(
  publicKey: string,
  token: string,
  permission: Promise<NotificationPermission>,
  previousDeactivation: Promise<void> | undefined,
): Promise<boolean> {
  if ((await permission) !== 'granted') return false;
  await previousDeactivation?.catch(() => undefined);
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active) throw new Error('El Service Worker aún no está listo.');
  const key = applicationKey(publicKey);
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && !hasApplicationKey(subscription, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  if (localStorage.getItem(AUTH_TOKEN_KEY) !== token) return false;
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  if (localStorage.getItem(AUTH_TOKEN_KEY) !== token) {
    await subscription.unsubscribe();
    return false;
  }

  await axios.put(`${getApiBaseUrl().replace(/\/$/, '')}/push/subscription`, subscription.toJSON(), {
    headers: headers(token),
    timeout: 5000,
  });
  return true;
}

export function deactivatePush(token: string): Promise<void> {
  if (!supportsPush()) return Promise.resolve();
  if (pendingDeactivation) return pendingDeactivation;
  pendingDeactivation = disablePush(token, pendingActivation).finally(() => {
    pendingDeactivation = undefined;
  });
  return pendingDeactivation;
}

async function disablePush(token: string, previousActivation: Promise<boolean> | undefined): Promise<void> {
  await previousActivation?.catch(() => undefined);
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  const [remote, local] = await Promise.allSettled([
    axios.delete(`${getApiBaseUrl().replace(/\/$/, '')}/push/subscription`, {
      data: { endpoint: subscription.endpoint },
      headers: headers(token),
      timeout: 3500,
    }),
    subscription.unsubscribe(),
  ]);
  if (remote.status === 'rejected' && (local.status === 'rejected' || !local.value)) {
    throw new Error('No se pudo desvincular este navegador.');
  }
}
