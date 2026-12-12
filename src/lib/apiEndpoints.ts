/**
 * Centralized API endpoint definitions (Single Source of Truth).
 * Search by name (e.g. `api_login`, `api_books`, `api_authors`) to jump
 * straight to every place an endpoint is defined and called.
 */
export const API_ENDPOINTS = {
  // Authentication
  api_login: "/auth/login",
  api_register: "/auth/register",
  api_me: "/auth/me",
  api_logout: "/auth/logout",

  // Spellbooks (Books)
  api_books: "/books",
  api_book_by_id: (id: number | string) => `/books/${id}`,

  // Master Authors
  api_authors: "/authors",
  api_author_by_id: (id: number | string) => `/authors/${id}`,

  // Publishing Houses
  api_publishers: "/publishers",
  api_publisher_by_id: (id: number | string) => `/publishers/${id}`,
} as const;
