"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import {
  apiDelete,
  ApiError,
  apiGet,
  apiPost,
  apiPut,
  extractFieldErrors,
} from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { bookSchema, validateForm } from "@/lib/validation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { GrimoireModal } from "@/components/modals/GrimoireModal";
import { EvanescoModal } from "@/components/modals/EvanescoModal";
import { SpellActionButtons } from "@/components/ui/SpellActionButtons";
import { WizardingLoader } from "@/components/magic/WizardingLoader";
import type {
  ApiResponse,
  Author,
  Book,
  PaginatedResponse,
  PaginationMeta,
  Publisher,
} from "@/types/api";

interface BookFormState {
  title: string;
  isbn: string;
  published_year: string;
  author_id: string;
  publisher_id: string;
  description: string;
}

const EMPTY_FORM: BookFormState = {
  title: "",
  isbn: "",
  published_year: "",
  author_id: "",
  publisher_id: "",
  description: "",
};

const DEFAULT_META: PaginationMeta = {
  current_page: 1,
  per_page: 10,
  total: 0,
  last_page: 1,
};

export default function BooksPage() {
  const { refreshCatalogCounts } = useAuth();
  const { showToast } = useToast();

  const [books, setBooks] = useState<Book[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(DEFAULT_META);
  const [loading, setLoading] = useState(true);

  // Filters & sorting
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [authorFilter, setAuthorFilter] = useState("");
  const [publisherFilter, setPublisherFilter] = useState("");
  const [sortOption, setSortOption] = useState("created_at:desc");
  const [page, setPage] = useState(1);

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [form, setForm] = useState<BookFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // Evanesco state
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Open modal automatically if navigated from Great Hall "Inscribe Tome" button
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("inscribe") === "1") {
      const timer = window.setTimeout(() => {
        setEditingBook(null);
        setForm(EMPTY_FORM);
        setFormError(null);
        setFieldErrors({});
        setFormOpen(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadMasterOptions = useCallback(async () => {
    try {
      const [authorsRes, publishersRes] = await Promise.all([
        apiGet<PaginatedResponse<Author>>(API_ENDPOINTS.api_authors, {
          per_page: 100,
        }),
        apiGet<PaginatedResponse<Publisher>>(API_ENDPOINTS.api_publishers, {
          per_page: 100,
        }),
      ]);
      setAuthors(authorsRes.data ?? []);
      setPublishers(publishersRes.data ?? []);
    } catch {
      // Handled gracefully
    }
  }, []);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    const [sort_by, sort_order] = sortOption.split(":") as [
      string,
      "asc" | "desc"
    ];
    try {
      const res = await apiGet<PaginatedResponse<Book>>(API_ENDPOINTS.api_books, {
        page,
        per_page: 10,
        search: debouncedSearch || undefined,
        author_id: authorFilter || undefined,
        publisher_id: publisherFilter || undefined,
        sort_by,
        sort_order,
      });
      setBooks(res.data ?? []);
      setMeta(res.meta ?? DEFAULT_META);
    } catch (error) {
      if (error instanceof ApiError && error.status !== 401) {
        showToast(error.message, "error");
      }
    } finally {
      setLoading(false);
    }
  }, [
    authorFilter,
    debouncedSearch,
    page,
    publisherFilter,
    showToast,
    sortOption,
  ]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadMasterOptions();
      }
    });
    return () => {
      active = false;
    };
  }, [loadMasterOptions]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadBooks();
      }
    });
    return () => {
      active = false;
    };
  }, [loadBooks]);

  const openCreateModal = () => {
    setEditingBook(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFieldErrors({});
    setFormOpen(true);
  };

  const openEditModal = (book: Book) => {
    setEditingBook(book);
    setForm({
      title: book.title || "",
      isbn: book.isbn || "",
      published_year: book.published_year ? String(book.published_year) : "",
      author_id: book.author_id ? String(book.author_id) : "",
      publisher_id: book.publisher_id ? String(book.publisher_id) : "",
      description: book.description || "",
    });
    setFormError(null);
    setFieldErrors({});
    setFormOpen(true);
  };

  const handleFieldChange = (field: keyof BookFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const validation = validateForm(bookSchema, form);
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    const payload = validation.data;

    try {
      if (editingBook) {
        const res = await apiPut<ApiResponse<Book>>(
          API_ENDPOINTS.api_book_by_id(editingBook.id),
          payload
        );
        showToast(res.message || "Spellbook transfigured.", "success");
      } else {
        const res = await apiPost<ApiResponse<Book>>(
          API_ENDPOINTS.api_books,
          payload
        );
        showToast(res.message || "Spellbook inscribed in the vault.", "success");
      }
      setFormOpen(false);
      await loadBooks();
      void refreshCatalogCounts();
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        setFieldErrors(extractFieldErrors(error));
      } else {
        setFormError("Unable to complete inscription.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBook) return;
    setDeleting(true);
    try {
      const res = await apiDelete<ApiResponse<null>>(
        API_ENDPOINTS.api_book_by_id(deletingBook.id)
      );
      showToast(res.message || "Spellbook banished from the vault.", "info");
      setDeletingBook(null);
      await loadBooks();
      void refreshCatalogCounts();
    } catch (error) {
      if (error instanceof ApiError) {
        showToast(error.message, "error", 4000);
      }
    } finally {
      setDeleting(false);
    }
  };

  const startIndex =
    meta.total === 0 ? 0 : (meta.current_page - 1) * meta.per_page + 1;
  const endIndex = Math.min(meta.current_page * meta.per_page, meta.total);

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      authorFilter ||
      publisherFilter ||
      sortOption !== "created_at:desc"
  );

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setAuthorFilter("");
    setPublisherFilter("");
    setSortOption("created_at:desc");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Enchanted Banner */}
      <section className="arcane-hero rounded-2xl p-6 text-white">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDE68A]">
              Restricted &amp; Open Vault
            </p>
            <h2 className="font-arcane mt-1 text-xl font-bold tracking-[0.025em] sm:text-2xl">
              The Enchanted Bookshelf
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {[
                "Accio: Search",
                "Inscribe: Add",
                "Transfigure: Edit",
                "Evanesco: Banish",
              ].map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-slate-100"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="btn-spell-add h-[40px] shrink-0"
          >
            <Wand2 className="h-4 w-4 text-[#FDE68A]" />
            <span>Inscribe Tome</span>
          </button>
        </div>
      </section>

      {/* Search, Filter & Sort Controls */}
      <section className="magic-card p-3.5 sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700/70" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Accio tome by title or ISBN..."
              aria-label="Search spellbooks by title or ISBN"
              className="grimoire-input h-[42px] pl-10 pr-9"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setDebouncedSearch("");
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-amber-100/80 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="lg:col-span-3">
            <select
              value={authorFilter}
              onChange={(e) => {
                setAuthorFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by Master Author"
              className="grimoire-input grimoire-select h-[42px]"
            >
              <option value="">All Master Authors</option>
              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              value={publisherFilter}
              onChange={(e) => {
                setPublisherFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by Publishing House"
              className="grimoire-input grimoire-select h-[42px]"
            >
              <option value="">All Publishing Houses</option>
              {publishers.map((publisher) => (
                <option key={publisher.id} value={publisher.id}>
                  {publisher.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              aria-label="Sort spellbooks"
              className="grimoire-input grimoire-select h-[42px]"
            >
              <option value="created_at:desc">Newest First</option>
              <option value="title:asc">Title (A–Z)</option>
              <option value="title:desc">Title (Z–A)</option>
              <option value="published_year:desc">Era (Newest)</option>
              <option value="published_year:asc">Era (Oldest)</option>
            </select>
          </div>
        </div>

        {hasActiveFilters ? (
          <div className="mt-3 flex items-center justify-between border-t border-amber-900/10 pt-2.5 text-xs">
            <span className="text-slate-500">
              Showing filtered vault results
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold text-[#2563EB] transition-colors hover:bg-blue-50"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : null}
      </section>

      {/* Spellbooks Table */}
      <section className="magic-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="bg-[#090F1E] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FDE68A]">
                <th className="w-12 px-4 py-3.5 text-center">No</th>
                <th className="px-5 py-3.5">Tome &amp; ISBN</th>
                <th className="px-5 py-3.5">Master Author</th>
                <th className="px-5 py-3.5">House</th>
                <th className="px-5 py-3.5">Era</th>
                <th className="px-5 py-3.5 text-right">Spells</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-900/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-4">
                    <WizardingLoader
                      variant="time-turner"
                      label="Casting Revelio across the bookshelves..."
                    />
                  </td>
                </tr>
              ) : books.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-xs font-medium text-slate-500"
                  >
                    No spellbooks matched your enchantment. Try clearing filters
                    or inscribing a new tome.
                  </td>
                </tr>
              ) : (
                books.map((book, index) => (
                  <tr
                    key={book.id}
                    className="transition-colors hover:bg-amber-50/45"
                  >
                    <td className="px-4 py-3.5 text-center text-xs font-semibold tabular-nums text-slate-500">
                      {(meta.current_page - 1) * meta.per_page + index + 1}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0F172A]">
                        {book.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {book.isbn}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {book.author?.name || "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
                        {book.publisher?.name || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums text-slate-700">
                      {book.published_year}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <SpellActionButtons
                        itemName={book.title}
                        onEdit={() => openEditModal(book)}
                        onDelete={() => setDeletingBook(book)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-amber-900/12 bg-[#FFFDF8] px-5 py-3.5 text-xs text-slate-600 sm:flex-row">
          <p className="tabular-nums">
            Revealing {startIndex}–{endIndex} of {meta.total} tomes
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={meta.current_page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-amber-900/15 bg-white px-3 py-1.5 font-semibold text-slate-700 transition-colors hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <span className="px-2 font-semibold tabular-nums text-[#0F172A]">
              Scroll {meta.current_page} / {Math.max(1, meta.last_page)}
            </span>
            <button
              type="button"
              disabled={meta.current_page >= meta.last_page || loading}
              onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-amber-900/15 bg-white px-3 py-1.5 font-semibold text-slate-700 transition-colors hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Create / Edit Grimoire Modal */}
      <GrimoireModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingBook ? "Transfigure Tome" : "Inscribe New Tome"}
        subtitle="Record or amend spellbook details synced directly with the Laravel vault."
      >
        {formError ? (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-300/70 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-[#9F1239]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{formError}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="book-title"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700"
            >
              Tome Title *
            </label>
            <input
              id="book-title"
              type="text"
              required
              minLength={2}
              maxLength={255}
              aria-invalid={Boolean(fieldErrors.title)}
              value={form.title}
              onChange={(e) => handleFieldChange("title", e.target.value)}
              placeholder="e.g. The Pixel Grimoire"
              className={`grimoire-input ${
                fieldErrors.title ? "grimoire-input-error" : ""
              }`}
            />
            {fieldErrors.title ? (
              <p className="mt-1 text-xs font-medium text-[#9F1239]">
                {fieldErrors.title}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-isbn"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700"
              >
                ISBN *
              </label>
              <input
                id="book-isbn"
                type="text"
                required
                minLength={10}
                maxLength={25}
                aria-invalid={Boolean(fieldErrors.isbn)}
                value={form.isbn}
                onChange={(e) => handleFieldChange("isbn", e.target.value)}
                placeholder="978-602-1001-01"
                className={`grimoire-input ${
                  fieldErrors.isbn ? "grimoire-input-error" : ""
                }`}
              />
              {fieldErrors.isbn ? (
                <p className="mt-1 text-xs font-medium text-[#9F1239]">
                  {fieldErrors.isbn}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="book-year"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700"
              >
                Published Era (Year) *
              </label>
              <input
                id="book-year"
                type="number"
                required
                min={1450}
                max={new Date().getFullYear() + 1}
                aria-invalid={Boolean(fieldErrors.published_year)}
                value={form.published_year}
                onChange={(e) =>
                  handleFieldChange("published_year", e.target.value)
                }
                placeholder="2026"
                className={`grimoire-input ${
                  fieldErrors.published_year ? "grimoire-input-error" : ""
                }`}
              />
              {fieldErrors.published_year ? (
                <p className="mt-1 text-xs font-medium text-[#9F1239]">
                  {fieldErrors.published_year}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-author"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700"
              >
                Master Author *
              </label>
              <select
                id="book-author"
                required
                aria-invalid={Boolean(fieldErrors.author_id)}
                value={form.author_id}
                onChange={(e) => handleFieldChange("author_id", e.target.value)}
                className={`grimoire-input grimoire-select ${
                  fieldErrors.author_id ? "grimoire-input-error" : ""
                }`}
              >
                <option value="">Select Master Author</option>
                {authors.map((author) => (
                  <option key={author.id} value={author.id}>
                    {author.name}
                  </option>
                ))}
              </select>
              {fieldErrors.author_id ? (
                <p className="mt-1 text-xs font-medium text-[#9F1239]">
                  {fieldErrors.author_id}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="book-publisher"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700"
              >
                Publishing House *
              </label>
              <select
                id="book-publisher"
                required
                aria-invalid={Boolean(fieldErrors.publisher_id)}
                value={form.publisher_id}
                onChange={(e) =>
                  handleFieldChange("publisher_id", e.target.value)
                }
                className={`grimoire-input grimoire-select ${
                  fieldErrors.publisher_id ? "grimoire-input-error" : ""
                }`}
              >
                <option value="">Select Publishing House</option>
                {publishers.map((publisher) => (
                  <option key={publisher.id} value={publisher.id}>
                    {publisher.name}
                  </option>
                ))}
              </select>
              {fieldErrors.publisher_id ? (
                <p className="mt-1 text-xs font-medium text-[#9F1239]">
                  {fieldErrors.publisher_id}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="book-description"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700"
            >
              Arcane Synopsis
            </label>
            <textarea
              id="book-description"
              rows={3}
              maxLength={2000}
              aria-invalid={Boolean(fieldErrors.description)}
              value={form.description}
              onChange={(e) => handleFieldChange("description", e.target.value)}
              placeholder="Brief chronicle of this tome's contents..."
              className={`grimoire-input resize-none ${
                fieldErrors.description ? "grimoire-input-error" : ""
              }`}
            />
            {fieldErrors.description ? (
              <p className="mt-1 text-xs font-medium text-[#9F1239]">
                {fieldErrors.description}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-amber-900/12 pt-4">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-amber-900/20 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-amber-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-spell-add"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FDE68A]" />
              <span>{submitting ? "Sealing..." : "Seal Inscription"}</span>
            </button>
          </div>
        </form>
      </GrimoireModal>

      {/* Evanesco Delete Modal */}
      <EvanescoModal
        isOpen={Boolean(deletingBook)}
        onClose={() => setDeletingBook(null)}
        onConfirm={handleConfirmDelete}
        itemName={deletingBook?.title ?? ""}
        isSubmitting={deleting}
      />
    </div>
  );
}
