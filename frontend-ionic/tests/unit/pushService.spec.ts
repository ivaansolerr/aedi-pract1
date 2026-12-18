import axios from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import api from '@/services/api';
import { activatePush, deactivatePush, inspectPush } from '@/services/pushService';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false } }));
vi.mock('axios', () => ({ default: { put: vi.fn(), delete: vi.fn() } }));
vi.mock('@/services/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  AUTH_TOKEN_KEY: 'auth_token',
  getApiBaseUrl: () => 'https://app.example.org/api',
}));

const endpoint = 'https://fcm.googleapis.com/fcm/send/dispositivo';
const requestPermission = vi.fn();
const readSubscription = vi.fn();
const unsubscribe = vi.fn();
const subscribe = vi.fn();
const device = { endpoint, unsubscribe, options: { applicationServerKey: null }, toJSON: () => ({ endpoint }) };
const registration = { active: true, pushManager: { getSubscription: readSubscription, subscribe } };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('PushManager', function PushManager() {});
  vi.stubGlobal('Notification', { permission: 'default', requestPermission });
  vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => registration } });
  localStorage.setItem('auth_token', 'cuenta-actual');
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('registro Web Push', () => {
  it('consulta el estado sin solicitar permisos', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { publicKey: 'AQ' } });
    readSubscription.mockResolvedValue(device);
    vi.mocked(api.post).mockResolvedValue({ data: { active: false } });
    expect(await inspectPush()).toEqual({ publicKey: 'AQ', active: false });
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('respeta la denegación y activa solo después de confirmar el alta', async () => {
    requestPermission.mockResolvedValue('granted').mockResolvedValueOnce('denied');
    expect(await activatePush('AQ', 'cuenta-actual')).toBe(false);
    expect(subscribe).not.toHaveBeenCalled();
    subscribe.mockResolvedValue(device);
    vi.mocked(axios.put).mockRejectedValueOnce(new Error('API desconectada')).mockResolvedValueOnce(undefined);
    await expect(activatePush('AQ', 'cuenta-actual')).rejects.toThrow('API desconectada');
    expect(await activatePush('AQ', 'cuenta-actual')).toBe(true);
    expect(axios.put).toHaveBeenLastCalledWith(
      'https://app.example.org/api/push/subscription',
      { endpoint },
      expect.objectContaining({ headers: { Authorization: 'Bearer cuenta-actual' } }),
    );
  });

  it('cancela el navegador local si la desvinculación falla sin red', async () => {
    readSubscription.mockResolvedValue(device);
    unsubscribe.mockResolvedValue(true);
    vi.mocked(axios.delete).mockRejectedValue(new Error('Sin conexión'));
    await expect(deactivatePush('cuenta-anterior')).resolves.toBeUndefined();
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(axios.delete).toHaveBeenCalledExactlyOnceWith(
      'https://app.example.org/api/push/subscription',
      expect.objectContaining({ headers: { Authorization: 'Bearer cuenta-anterior' }, data: { endpoint } }),
    );
  });
});
