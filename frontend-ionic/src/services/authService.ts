import api from './api';

import type { LoginCredentials, LoginResponse, ProfileResponse } from '@/types/models';

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>('/auth/login', credentials);
    return response.data;
  },

  async getProfile(): Promise<ProfileResponse> {
    const response = await api.get<ProfileResponse>('/auth/me');
    return response.data;
  },
};

export default authService;
