"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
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
import { publisherSchema, validateForm } from "@/lib/validation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { GrimoireModal } from "@/components/modals/GrimoireModal";
import { EvanescoModal } from "@/components/modals/EvanescoModal";
import { SpellActionButtons } from "@/components/ui/SpellActionButtons";
import { WizardingLoader } from "@/components/magic/WizardingLoader";
import type {
  ApiResponse,
  PaginatedResponse,
  PaginationMeta,
  Publisher,
} from "@/types/api";

interface PublisherFormState {
  name: string;
  address: string;
}

const EMPTY_FORM: PublisherFormState = {
  name: "",
  address: "",
};

const DEFAULT_META: PaginationMeta = {
  current_page: 1,
  per_page: 10,
  total: 0,
  last_page: 1,
};

export default function PublishersPage() {
  const { refreshCatalogCounts } = useAuth();
  const { showToast } = useToast();

  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(DEFAULT_META);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortOption, setSortOption] = useState("created_at:desc");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPublisher, setEditingPublisher] = useState<Publisher | null>(
    null
  );
  const [form, setForm] = useState<PublisherFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const [deletingPublisher, setDeletingPublisher] = useState<Publisher | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadPublishers = useCallback(async () => {
    setLoading(true);
    const [sort_by, sort_order] = sortOption.split(":") as [
      string,
      "asc" | "desc"
    ];
    try {
      const res = await apiGet<PaginatedResponse<Publisher>>(
        API_ENDPOINTS.api_publishers,
        {
          page,
          per_page: 10,
          search: debouncedSearch || undefined,
          sort_by,
          sort_order,
        }
      );
      setPublishers(res.data ?? []);
      setMeta(res.meta ?? DEFAULT_META);
    } catch (error) {
      if (error instanceof ApiError && error.status !== 401) {
        showToast(error.message, "error");
      }
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, showToast, sortOption]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadPublishers();
      }
    });
    return () => {
      active = false;
    };
  }, [loadPublishers]);

  const openCreateModal = () => {
    setEditingPublisher(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFieldErrors({});
    setFormOpen(true);
  };

  const openEditModal = (publisher: Publisher) => {
    setEditingPublisher(publisher);
    setForm({
      name: publisher.name || "",
      address: publisher.address || "",
    });
    setFormError(null);
    setFieldErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const validation = validateForm(publisherSchema, form);
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    const payload = validation.data;

    try {
      if (editingPublisher) {
        const res = await apiPut<ApiResponse<Publisher>>(
          API_ENDPOINTS.api_publisher_by_id(editingPublisher.id),
          payload
        );
        showToast(res.message || "Publishing house transfigured.", "success");
      } else {
        const res = await apiPost<ApiResponse<Publisher>>(
          API_ENDPOINTS.api_publishers,
          payload
        );
        showToast(res.message || "Publishing house chartered.", "success");
      }
      setFormOpen(false);
      await loadPublishers();
      void refreshCatalogCounts();
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        setFieldErrors(extractFieldErrors(error));
      } else {
        setFormError("Unable to seal publishing charter.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPublisher) return;
    setDeleting(true);
    try {
      const res = await apiDelete<ApiResponse<null>>(
        API_ENDPOINTS.api_publisher_by_id(deletingPublisher.id)
      );
      showToast(res.message || "Publishing house dissolved.", "info");
      setDeletingPublisher(null);
      await loadPublishers();
      void refreshCatalogCounts();
    } catch (error) {
      if (error instanceof ApiError) {
        // 409 Conflict Protego Toast displays exact Laravel backend message
        showToast(error.message, "error", 4200);
        setDeletingPublisher(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  const startIndex =
    meta.total === 0 ? 0 : (meta.current_page - 1) * meta.per_page + 1;
  const endIndex = Math.min(meta.current_page * meta.per_page, meta.total);

  return (
    <div className="space-y-6">
      {/* Enchanted Banner */}
      <section className="arcane-hero rounded-2xl p-6 text-white">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDE68A]">
              Royal Publishing Charters
            </p>
            <h2 className="font-arcane mt-1 text-xl font-bold tracking-[0.025em] sm:text-2xl">
              Wizarding Publishing Houses
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {[
                "Diagon Charter",
                "Colloportus: Strict 1:N",
                "Evanesco: Dissolve",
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
            <Sparkles className="h-4 w-4 text-[#FDE68A]" />
            <span>Charter House</span>
          </button>
        </div>
      </section>

      {/* Search & Sort Controls */}
      <section className="magic-card p-3.5 sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-9">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700/70" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Accio publishing house by name or realm..."
              aria-label="Search publishing houses"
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

          <div className="sm:col-span-3">
            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              aria-label="Sort publishing houses"
              className="grimoire-input grimoire-select h-[42px]"
            >
              <option value="created_at:desc">Newest First</option>
              <option value="name:asc">House (A–Z)</option>
              <option value="name:desc">House (Z–A)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Publishers Table */}
      <section className="magic-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="bg-[#090F1E] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FDE68A]">
                <th className="w-12 px-4 py-3.5 text-center">No</th>
                <th className="px-5 py-3.5">Publishing House</th>
                <th className="px-5 py-3.5">Realm / Address</th>
                <th className="px-5 py-3.5">Published Tomes</th>
                <th className="px-5 py-3.5 text-right">Spells</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-900/10">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-4">
                    <WizardingLoader
                      variant="time-turner"
                      label="Unrolling Diagon publishing charters..."
                    />
                  </td>
                </tr>
              ) : publishers.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-xs font-medium text-slate-500"
                  >
                    No publishing houses chartered yet.
                  </td>
                </tr>
              ) : (
                publishers.map((publisher, index) => (
                  <tr
                    key={publisher.id}
                    className="transition-colors hover:bg-amber-50/45"
                  >
                    <td className="px-4 py-3.5 text-center text-xs font-semibold tabular-nums text-slate-500">
                      {(meta.current_page - 1) * meta.per_page + index + 1}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#0F172A]">
                      {publisher.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {publisher.address || "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#2563EB]">
                        {publisher.books_count ?? 0}{" "}
                        {(publisher.books_count ?? 0) === 1 ? "tome" : "tomes"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <SpellActionButtons
                        itemName={publisher.name}
                        onEdit={() => openEditModal(publisher)}
                        onDelete={() => setDeletingPublisher(publisher)}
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
            Revealing {startIndex}–{endIndex} of {meta.total} publishing houses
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

      {/* Create / Edit Modal */}
      <GrimoireModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={
          editingPublisher
            ? "Transfigure Publishing House"
            : "Charter Publishing House"
        }
        subtitle="Establish or amend a wizarding publishing house in the Diagon registry."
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
              htmlFor="publisher-name"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700"
            >
              Publishing House Name *
            </label>
            <input
              id="publisher-name"
              type="text"
              required
              minLength={2}
              maxLength={150}
              aria-invalid={Boolean(fieldErrors.name)}
              value={form.name}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, name: e.target.value }));
                if (fieldErrors.name) {
                  setFieldErrors((prev) => ({ ...prev, name: "" }));
                }
              }}
              placeholder="e.g. Obsidian Press"
              className={`grimoire-input ${
                fieldErrors.name ? "grimoire-input-error" : ""
              }`}
            />
            {fieldErrors.name ? (
              <p className="mt-1 text-xs font-medium text-[#9F1239]">
                {fieldErrors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="publisher-address"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700"
            >
              Realm / Address
            </label>
            <textarea
              id="publisher-address"
              rows={3}
              maxLength={500}
              aria-invalid={Boolean(fieldErrors.address)}
              value={form.address}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, address: e.target.value }));
                if (fieldErrors.address) {
                  setFieldErrors((prev) => ({ ...prev, address: "" }));
                }
              }}
              placeholder="e.g. Jakarta, Indonesia"
              className={`grimoire-input resize-none ${
                fieldErrors.address ? "grimoire-input-error" : ""
              }`}
            />
            {fieldErrors.address ? (
              <p className="mt-1 text-xs font-medium text-[#9F1239]">
                {fieldErrors.address}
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
        isOpen={Boolean(deletingPublisher)}
        onClose={() => setDeletingPublisher(null)}
        onConfirm={handleConfirmDelete}
        itemName={deletingPublisher?.name ?? ""}
        description="Mirrors Laravel backend referential rules (returns HTTP 409 Conflict Protego Toast if books remain linked)."
        isSubmitting={deleting}
      />
    </div>
  );
}
