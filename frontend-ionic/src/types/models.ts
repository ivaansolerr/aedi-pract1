export type WorkType = 'movie' | 'series' | 'book' | (string & {});

export interface User {
  id: string;
  username: string;
  email?: string;
  avatar_url?: string | null;
  bio?: string | null;
  created_at?: string;
}

export interface Work {
  id: string;
  title: string;
  type: WorkType;
  genre: string;
  release_year: number;
  duration: string | number;
  synopsis: string;
  created_at?: string;
}

export interface CreateWorkData {
  title: string;
  type: WorkType;
  genre: string;
  release_year: number;
  duration: string;
  synopsis: string;
}

export interface UpdateWorkData {
  title?: string;
  type?: WorkType;
  genre?: string;
  release_year?: number;
  duration?: string;
  synopsis?: string;
}

export interface DebateComment {
  id: string;
  debate_id: string;
  user_id: string;
  content: string;
  author_name: string | null;
  created_at: string;
}

export interface Debate {
  id: string;
  work_id: string;
  user_id: string;
  title: string;
  description: string;
  created_at: string;
  author_name: string | null;
  work_title: string | null;
  comments?: DebateComment[];
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DebatesQuery {
  work_id?: string;
  page: number;
  limit: number;
}

export interface DebatesResponse {
  debates: Debate[];
  pagination: Pagination;
}

export interface WorkFilters {
  title: string;
  type: string;
  genre: string;
  release_year: string;
}

export interface WorksQuery extends Partial<WorkFilters> {
  page: number;
  limit: number;
}

export interface WorksResponse {
  works: Work[];
  pagination: Pagination;
}

export interface HealthStatus {
  available: boolean;
  status: string;
  checkedAt: string;
  message?: string;
}

export interface ApiErrorResponse {
  message: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
  message?: string;
}

export interface ProfileResponse {
  user: User;
}
