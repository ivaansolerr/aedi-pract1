import api from '@/services/api';
import type { Debate, DebateComment, DebatesQuery, DebatesResponse } from '@/types/models';

export const debateService = {
  async getDebates({ work_id, page, limit }: DebatesQuery): Promise<DebatesResponse> {
    const params = { page, limit, ...(work_id ? { work_id } : {}) };
    return (await api.get<DebatesResponse>('/debates', { params })).data;
  },

  async getDebateById(id: string): Promise<Debate> {
    return (await api.get<{ debate: Debate }>(`/debates/${id}`)).data.debate;
  },

  async createDebateForWork(workId: string, input: Pick<Debate, 'title' | 'description'>): Promise<Debate> {
    return (await api.post<{ message: string; debate: Debate }>(`/works/${workId}/debates`, input)).data.debate;
  },

  async addComment(id: string, content: string): Promise<DebateComment> {
    return (await api.post<{ comment: DebateComment }>(`/debates/${id}/comments`, { content })).data.comment;
  },

  async getSubscription(id: string): Promise<boolean> {
    return (await api.get<{ subscribed: boolean }>(`/debates/${id}/subscription`)).data.subscribed;
  },

  async setSubscription(id: string, subscribed: boolean): Promise<boolean> {
    const url = `/debates/${id}/subscription`;
    const response = subscribed
      ? await api.put<{ subscribed: boolean }>(url)
      : await api.delete<{ subscribed: boolean }>(url);
    return response.data.subscribed;
  },

  async deleteDebate(id: string): Promise<{ message: string }> {
    return (await api.delete<{ message: string }>(`/debates/${id}`)).data;
  },
};
