export interface ApiResponse<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
}

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  code: string;
  message: string;
  data: T[];
  meta: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  code?: string;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface User {
  id: number;
  name: string;
  email: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuthResponseData {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface Author {
  id: number;
  name: string;
  bio: string | null;
  books_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface AuthorPayload {
  name: string;
  bio?: string | null;
}

export interface Publisher {
  id: number;
  name: string;
  address: string | null;
  books_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface PublisherPayload {
  name: string;
  address?: string | null;
}

export interface Book {
  id: number;
  title: string;
  isbn: string;
  published_year: number;
  description: string | null;
  author_id: number;
  publisher_id: number;
  author?: Author | null;
  publisher?: Publisher | null;
  created_at?: string;
  updated_at?: string;
}

export interface BookPayload {
  title: string;
  isbn: string;
  published_year: number | string;
  description?: string | null;
  author_id: number | string;
  publisher_id: number | string;
}

export interface BooksQueryParams {
  page?: number;
  per_page?: number;
  search?: string;
  author_id?: number | string;
  publisher_id?: number | string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

export interface MasterQueryParams {
  page?: number;
  per_page?: number;
  search?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

export interface CatalogCounts {
  books: number;
  authors: number;
  publishers: number;
}
