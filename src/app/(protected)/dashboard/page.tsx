"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Feather,
  RefreshCw,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import { apiGet, ApiError } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { WizardingLoader } from "@/components/magic/WizardingLoader";
import type { Author, Book, PaginatedResponse, Publisher } from "@/types/api";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend
);

type PensieveRealm = "all" | "books" | "authors" | "publishers";

const REALM_OPTIONS: Array<{ id: PensieveRealm; label: string }> = [
  { id: "all", label: "All Realms" },
  { id: "books", label: "Spellbooks" },
  { id: "authors", label: "Master Authors" },
  { id: "publishers", label: "Houses" },
];

export default function DashboardPage() {
  const { refreshCatalogCounts } = useAuth();
  const { showToast } = useToast();

  const [realm, setRealm] = useState<PensieveRealm>("all");
  const [books, setBooks] = useState<Book[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [totals, setTotals] = useState({ books: 0, authors: 0, publishers: 0 });
  const [loading, setLoading] = useState(true);

  const loadGreatHallData = useCallback(async (showSpinner = false) => {
    if (showSpinner) {
      setLoading(true);
    }
    try {
      const [booksRes, authorsRes, publishersRes] = await Promise.all([
        apiGet<PaginatedResponse<Book>>(API_ENDPOINTS.api_books, {
          per_page: 100,
        }),
        apiGet<PaginatedResponse<Author>>(API_ENDPOINTS.api_authors, {
          per_page: 100,
        }),
        apiGet<PaginatedResponse<Publisher>>(API_ENDPOINTS.api_publishers, {
          per_page: 100,
        }),
      ]);

      const fetchedBooks = booksRes.data ?? [];
      const fetchedAuthors = authorsRes.data ?? [];
      const fetchedPublishers = publishersRes.data ?? [];

      setBooks(fetchedBooks);
      setAuthors(fetchedAuthors);
      setPublishers(fetchedPublishers);
      setTotals({
        books: booksRes.meta?.total ?? fetchedBooks.length,
        authors: authorsRes.meta?.total ?? fetchedAuthors.length,
        publishers: publishersRes.meta?.total ?? fetchedPublishers.length,
      });
      void refreshCatalogCounts();
    } catch (error) {
      if (error instanceof ApiError && error.status !== 401) {
        showToast(error.message, "error");
      }
    } finally {
      setLoading(false);
    }
  }, [refreshCatalogCounts, showToast]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadGreatHallData(false);
      }
    });
    return () => {
      active = false;
    };
  }, [loadGreatHallData]);

  // 1. Tomes per Publishing House (Vertical Bar)
  const publisherChartData = useMemo(() => {
    const countsByPublisher = new Map<string, number>();
    for (const pub of publishers) {
      countsByPublisher.set(pub.name, pub.books_count ?? 0);
    }
    if (publishers.every((p) => p.books_count === undefined)) {
      for (const book of books) {
        const name =
          book.publisher?.name ||
          publishers.find((p) => p.id === book.publisher_id)?.name ||
          "Uncharted";
        countsByPublisher.set(name, (countsByPublisher.get(name) ?? 0) + 1);
      }
    }
    const entries = Array.from(countsByPublisher.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    return {
      labels: entries.map(([name]) => name),
      datasets: [
        {
          label: "Inscribed Tomes",
          data: entries.map(([, count]) => count),
          backgroundColor: "#2563EB",
          hoverBackgroundColor: "#1D4ED8",
          borderRadius: 8,
          maxBarThickness: 48,
        },
      ],
    };
  }, [books, publishers]);

  // 2. Scrolls by Master Author (Horizontal Bar)
  const authorChartData = useMemo(() => {
    const countsByAuthor = new Map<string, number>();
    for (const author of authors) {
      countsByAuthor.set(author.name, author.books_count ?? 0);
    }
    if (authors.every((a) => a.books_count === undefined)) {
      for (const book of books) {
        const name =
          book.author?.name ||
          authors.find((a) => a.id === book.author_id)?.name ||
          "Unknown Author";
        countsByAuthor.set(name, (countsByAuthor.get(name) ?? 0) + 1);
      }
    }
    const entries = Array.from(countsByAuthor.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    return {
      labels: entries.map(([name]) => name),
      datasets: [
        {
          label: "Authored Scrolls",
          data: entries.map(([, count]) => count),
          backgroundColor: "#0F172A",
          hoverBackgroundColor: "#2563EB",
          borderRadius: 8,
          maxBarThickness: 28,
        },
      ],
    };
  }, [authors, books]);

  // 3. Time-Turner Chronicle by Era (Smooth Area Line)
  const eraChartData = useMemo(() => {
    const countsByYear = new Map<number, number>();
    for (const book of books) {
      const year = Number(book.published_year);
      if (!Number.isNaN(year) && year > 0) {
        countsByYear.set(year, (countsByYear.get(year) ?? 0) + 1);
      }
    }
    const entries = Array.from(countsByYear.entries()).sort(
      (a, b) => a[0] - b[0]
    );

    return {
      labels: entries.map(([year]) => String(year)),
      datasets: [
        {
          label: "Tomes Published",
          data: entries.map(([, count]) => count),
          borderColor: "#2563EB",
          backgroundColor: "rgba(37, 99, 235, 0.14)",
          pointBackgroundColor: "#FFFFFF",
          pointBorderColor: "#2563EB",
          pointBorderWidth: 2.5,
          pointRadius: 4.5,
          pointHoverRadius: 6.5,
          fill: true,
          tension: 0.35,
        },
      ],
    };
  }, [books]);

  const verticalBarOptions: ChartOptions<"bar"> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#090F1E",
          titleColor: "#FDE68A",
          bodyColor: "#F8FAFC",
          padding: 10,
          cornerRadius: 10,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#475569", font: { size: 11 } },
        },
        y: {
          beginAtZero: true,
          ticks: { precision: 0, color: "#64748B", font: { size: 11 } },
          grid: { color: "rgba(180, 140, 60, 0.12)" },
        },
      },
    }),
    []
  );

  const horizontalBarOptions: ChartOptions<"bar"> = useMemo(
    () => ({
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#090F1E",
          titleColor: "#FDE68A",
          bodyColor: "#F8FAFC",
          padding: 10,
          cornerRadius: 10,
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { precision: 0, color: "#64748B", font: { size: 11 } },
          grid: { color: "rgba(180, 140, 60, 0.12)" },
        },
        y: {
          grid: { display: false },
          ticks: { color: "#334155", font: { size: 11 } },
        },
      },
    }),
    []
  );

  const lineOptions: ChartOptions<"line"> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#090F1E",
          titleColor: "#FDE68A",
          bodyColor: "#F8FAFC",
          padding: 10,
          cornerRadius: 10,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#475569", font: { size: 11 } },
        },
        y: {
          beginAtZero: true,
          ticks: { precision: 0, color: "#64748B", font: { size: 11 } },
          grid: { color: "rgba(180, 140, 60, 0.12)" },
        },
      },
    }),
    []
  );

  const showPublisherChart = realm === "all" || realm === "publishers";
  const showAuthorChart = realm === "all" || realm === "authors";
  const showEraChart = realm === "all" || realm === "books";

  const overviewMeta = useMemo(() => {
    if (realm === "authors") {
      return {
        title: "Order of Master Authors",
        href: "/authors",
      };
    }
    if (realm === "publishers") {
      return {
        title: "Chartered Publishing Houses",
        href: "/publishers",
      };
    }
    return {
      title: "Latest Scrolls in the Vault",
      href: "/books",
    };
  }, [realm]);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="arcane-hero relative overflow-hidden rounded-2xl p-6 text-white">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDE68A]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Marauder&apos;s Library Registry</span>
            </p>
            <h2 className="font-arcane mt-1.5 text-2xl font-bold tracking-[0.025em] text-white">
              The Great Hall Archives
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-200/90">
              Cast Revelio across enchanted spellbooks, master authors, and
              wizarding publishing houses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadGreatHallData(true)}
              disabled={loading}
              aria-label="Refresh archive analytics"
              className="inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Revelio</span>
            </button>
            <Link href="/books?inscribe=1" className="btn-spell-add h-[40px]">
              <Wand2 className="h-4 w-4 text-[#FDE68A]" />
              <span>Inscribe Tome</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Pensieve Realm Filter */}
      <section className="magic-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-600" />
          <span className="text-xs font-semibold tracking-wide text-[#0F172A]">
            Pensieve Realm Filter
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Pensieve Realm Filter"
          className="flex flex-wrap items-center gap-1.5"
        >
          {REALM_OPTIONS.map((option) => {
            const active = realm === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRealm(option.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#2563EB] text-white shadow-[0_6px_14px_-6px_rgba(37,99,235,0.7)]"
                    : "border border-amber-900/12 bg-white text-slate-600 hover:border-amber-500/40 hover:text-[#0F172A]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/books"
          className="magic-card magic-card-interactive block p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-800">
              Inscribed Spellbooks
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
              <BookOpen className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-[30px] font-bold leading-none tabular-nums text-[#0F172A]">
            {loading ? "—" : totals.books}
          </p>
          <p className="mt-2 text-xs font-medium text-[#2563EB]">
            Restricted &amp; Open Vault
          </p>
        </Link>

        <Link
          href="/authors"
          className="magic-card magic-card-interactive block p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-800">
              Master Authors
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Feather className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-[30px] font-bold leading-none tabular-nums text-[#0F172A]">
            {loading ? "—" : totals.authors}
          </p>
          <p className="mt-2 text-xs font-medium text-amber-800">
            Order of the Enchanted Quill
          </p>
        </Link>

        <Link
          href="/publishers"
          className="magic-card magic-card-interactive block p-5 sm:col-span-2 lg:col-span-1"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-800">
              Publishing Houses
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-[#0F172A]">
              <Building2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-[30px] font-bold leading-none tabular-nums text-[#0F172A]">
            {loading ? "—" : totals.publishers}
          </p>
          <p className="mt-2 text-xs font-medium text-slate-600">
            Chartered Diagon Presses
          </p>
        </Link>
      </section>

      {/* 3 Interactive Chart.js Visualizations */}
      <section className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-2">
        {showPublisherChart ? (
          <div
            className={`magic-card min-w-0 p-4 sm:p-5 ${
              realm === "publishers" ? "lg:col-span-2" : ""
            }`}
          >
            <h3 className="font-arcane text-base font-bold text-[#0F172A]">
              Tomes per Publishing House
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Distribution of cataloged spellbooks across chartered presses
            </p>
            <div className="mt-4 h-[256px] w-full">
              {publisherChartData.labels.length > 0 ? (
                <Bar data={publisherChartData} options={verticalBarOptions} />
              ) : loading ? (
                <div className="flex h-full items-center justify-center">
                  <WizardingLoader
                    variant="time-turner"
                    label="Summoning house records..."
                    compact
                  />
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  No publishing house telemetry yet.
                </div>
              )}
            </div>
          </div>
        ) : null}

        {showAuthorChart ? (
          <div
            className={`magic-card min-w-0 p-4 sm:p-5 ${
              realm === "authors" ? "lg:col-span-2" : ""
            }`}
          >
            <h3 className="font-arcane text-base font-bold text-[#0F172A]">
              Scrolls by Master Author
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Leading contributors in the Order of the Enchanted Quill
            </p>
            <div className="mt-4 h-[256px] w-full">
              {authorChartData.labels.length > 0 ? (
                <Bar data={authorChartData} options={horizontalBarOptions} />
              ) : loading ? (
                <div className="flex h-full items-center justify-center">
                  <WizardingLoader
                    variant="time-turner"
                    label="Summoning author ledger..."
                    compact
                  />
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  No master author telemetry yet.
                </div>
              )}
            </div>
          </div>
        ) : null}

        {showEraChart ? (
          <div className="magic-card min-w-0 p-4 sm:p-5 lg:col-span-2">
            <h3 className="font-arcane text-base font-bold text-[#0F172A]">
              Time-Turner Chronicle by Era
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Spellbook inscriptions recorded across publication eras
            </p>
            <div className="mt-4 h-[240px] w-full">
              {eraChartData.labels.length > 0 ? (
                <Line data={eraChartData} options={lineOptions} />
              ) : loading ? (
                <div className="flex h-full items-center justify-center">
                  <WizardingLoader
                    variant="time-turner"
                    label="Winding the Time-Turner..."
                    compact
                  />
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  No publication era telemetry yet.
                </div>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {/* Filtered Overview Table */}
      <section className="magic-card overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-amber-900/12 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-arcane text-base font-bold text-[#0F172A]">
              {overviewMeta.title}
            </h3>
            <p className="text-xs text-slate-500">
              Quick preview from the active Pensieve realm
            </p>
          </div>
          <Link
            href={overviewMeta.href}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] transition-colors hover:text-blue-800"
          >
            <span>Open Full Vault</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          {realm === "authors" ? (
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="bg-[#090F1E] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FDE68A]">
                  <th className="w-12 px-4 py-3 text-center">No</th>
                  <th className="px-5 py-3">Master Author</th>
                  <th className="px-5 py-3">Chronicle &amp; Bio</th>
                  <th className="px-5 py-3 text-right">Tomes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-900/10">
                {authors.slice(0, 5).map((author, index) => (
                  <tr key={author.id} className="hover:bg-amber-50/45">
                    <td className="px-4 py-3.5 text-center text-xs font-semibold tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#0F172A]">
                      {author.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {author.bio || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                        {author.books_count ?? 0} tomes
                      </span>
                    </td>
                  </tr>
                ))}
                {!loading && authors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-8 text-center text-xs text-slate-500"
                    >
                      No master authors recorded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          ) : realm === "publishers" ? (
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="bg-[#090F1E] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FDE68A]">
                  <th className="w-12 px-4 py-3 text-center">No</th>
                  <th className="px-5 py-3">Publishing House</th>
                  <th className="px-5 py-3">Realm / Address</th>
                  <th className="px-5 py-3 text-right">Published Tomes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-900/10">
                {publishers.slice(0, 5).map((publisher, index) => (
                  <tr key={publisher.id} className="hover:bg-amber-50/45">
                    <td className="px-4 py-3.5 text-center text-xs font-semibold tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#0F172A]">
                      {publisher.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {publisher.address || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                        {publisher.books_count ?? 0} tomes
                      </span>
                    </td>
                  </tr>
                ))}
                {!loading && publishers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-8 text-center text-xs text-slate-500"
                    >
                      No publishing houses chartered yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="bg-[#090F1E] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FDE68A]">
                  <th className="w-12 px-4 py-3 text-center">No</th>
                  <th className="px-5 py-3">Tome &amp; ISBN</th>
                  <th className="px-5 py-3">Master Author</th>
                  <th className="px-5 py-3">House</th>
                  <th className="px-5 py-3 text-right">Era</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-900/10">
                {books.slice(0, 5).map((book, index) => (
                  <tr key={book.id} className="hover:bg-amber-50/45">
                    <td className="px-4 py-3.5 text-center text-xs font-semibold tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0F172A]">
                        {book.title}
                      </p>
                      <p className="text-xs text-slate-500">{book.isbn}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {book.author?.name || "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
                        {book.publisher?.name || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-700">
                      {book.published_year}
                    </td>
                  </tr>
                ))}
                {!loading && books.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-8 text-center text-xs text-slate-500"
                    >
                      No spellbooks inscribed in the vault yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
