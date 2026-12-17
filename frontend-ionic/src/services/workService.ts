import api from '@/services/api';
import type { WorksQuery, WorksResponse, Work, CreateWorkData, UpdateWorkData } from '@/types/models';

export const workService = {
  async getWorks(query: WorksQuery): Promise<WorksResponse> {
    const params = Object.fromEntries(
      Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== ''),
    );
    const response = await api.get<WorksResponse>('/works', { params });
    return response.data;
  },

  async getWorkById(id: string): Promise<Work> {
    const response = await api.get<{ work: Work }>(`/works/${id}`);
    return response.data.work;
  },

  async createWork(data: CreateWorkData): Promise<Work> {
    const response = await api.post<{ message: string; work: Work }>('/works', data);
    return response.data.work;
  },

  async updateWork(id: string, data: UpdateWorkData): Promise<Work> {
    const response = await api.put<{ message: string; work: Work }>(`/works/${id}`, data);
    return response.data.work;
  },

  async deleteWork(id: string): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/works/${id}`);
    return response.data;
  },
};
