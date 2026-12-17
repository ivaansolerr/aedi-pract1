import api, { getApiBaseUrl } from './api';

import type { HealthStatus } from '@/types/models';

export function getBackendRootUrl(apiBaseUrl: string = getApiBaseUrl()): string {
  return apiBaseUrl.replace(/\/api\/?$/, '');
}

export async function checkHealth(): Promise<HealthStatus> {
  const checkedAt = new Date().toISOString();
  try {
    const response = await api.get<{ status?: string }>('/health', {
      baseURL: getBackendRootUrl(),
    });
    return {
      available: response.data?.status === 'ok',
      status: response.data?.status ?? 'ok',
      checkedAt,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'No se pudo conectar con el servidor.';
    return {
      available: false,
      status: 'down',
      checkedAt,
      message,
    };
  }
}

export const healthService = {
  checkHealth,
  getBackendRootUrl,
};

export default healthService;
