import api from './api';
import type { User } from '../types/auth';
import type { ProfileStats } from '../types/library';

export interface UpdateProfilePayload {
  username?: string;
  avatarUrl?: string | null;
}

export const profileService = {
  async getProfile(): Promise<User> {
    const { data } = await api.get<User>('/me');
    return data;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<User> {
    const { data } = await api.patch<User>('/me', payload);
    return data;
  },

  async getStats(): Promise<ProfileStats> {
    const { data } = await api.get<ProfileStats>('/me/stats');
    return data;
  },

  async deleteAccount(): Promise<void> {
    await api.delete('/me');
  },
};
