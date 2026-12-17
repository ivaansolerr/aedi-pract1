import api from '@/services/api';
import type { WorksQuery, WorksResponse, Work } from '@/types/models';

export const workService = {
  async getWorks(query: WorksQuery): Promise<WorksResponse> {
    const params = Object.fromEntries(
      Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== ''),
    );
    const response = await api.get<WorksResponse>('/works', { params });
    return response.data;
  },

  async getWorkById(id: string): Promise<Work> {
    const response = await api.get<Work>(`/works/${id}`);
    return response.data;
  },
};
