import api from '@/services/api';
import type { WorksQuery, WorksResponse } from '@/types/models';

export const workService = {
  async getWorks(query: WorksQuery): Promise<WorksResponse> {
    const params = Object.fromEntries(
      Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== ''),
    );
    const response = await api.get<WorksResponse>('/works', { params });
    return response.data;
  },
};
