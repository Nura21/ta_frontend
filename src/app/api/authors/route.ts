import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/sqliteDb";
import { requireAuthUser, validationErrorResponse } from "@/lib/server/jwtAuth";

const ALLOWED_SORT: Record<string, string> = {
  created_at: "a.created_at",
  name: "a.name",
  id: "a.id",
};

export async function GET(request: Request) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
  const perPage = Math.min(
    100,
    Math.max(1, Number(searchParams.get("per_page") || 10) || 10)
  );
  const search = (searchParams.get("search") || "").trim();
  const sortByParam = searchParams.get("sort_by") || "created_at";
  const sortOrder =
    (searchParams.get("sort_order") || "desc").toLowerCase() === "asc"
      ? "ASC"
      : "DESC";
  const sortCol = ALLOWED_SORT[sortByParam] || "a.created_at";

  const whereSql = search
    ? "WHERE lower(a.name) LIKE ? OR lower(COALESCE(a.bio, '')) LIKE ?"
    : "";
  const params = search
    ? [`%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`]
    : [];

  const db = getDb();
  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM ta_mtr_authors a ${whereSql}`)
    .get(...params) as { total: number };

  const total = countRow.total;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const offset = (page - 1) * perPage;

  const rows = db
    .prepare(
      `SELECT
        a.id, a.name, a.bio, a.created_at, a.updated_at,
        COUNT(b.id) as books_count
      FROM ta_mtr_authors a
      LEFT JOIN ta_trs_books b ON b.author_id = a.id
      ${whereSql}
      GROUP BY a.id
      ORDER BY ${sortCol} ${sortOrder}, a.id DESC
      LIMIT ? OFFSET ?`
    )
    .all(...params, perPage, offset);

  return NextResponse.json({
    success: true,
    code: "AUTHORS_RETRIEVED",
    message: "Authors retrieved successfully.",
    data: rows,
    meta: {
      current_page: page,
      per_page: perPage,
      total,
      last_page: lastPage,
    },
  });
}

export async function POST(request: Request) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return validationErrorResponse({ name: ["Invalid JSON payload."] });
  }

  const name = String(body.name ?? "").trim();
  const bio =
    body.bio === null || body.bio === undefined
      ? null
      : String(body.bio).trim() || null;

  if (!name || name.length < 2) {
    return validationErrorResponse({
      name: ["The name field must be at least 2 characters."],
    });
  }

  const db = getDb();
  const now = new Date().toISOString();
  const inserted = db
    .prepare(
      `INSERT INTO ta_mtr_authors (name, bio, created_at, updated_at)
       VALUES (?, ?, ?, ?)`
    )
    .run(name, bio, now, now);

  const created = db
    .prepare(
      `SELECT id, name, bio, created_at, updated_at, 0 as books_count
       FROM ta_mtr_authors WHERE id = ?`
    )
    .get(Number(inserted.lastInsertRowid));

  return NextResponse.json(
    {
      success: true,
      code: "AUTHOR_CREATED",
      message: "Master author summoned successfully.",
      data: created,
    },
    { status: 201 }
  );
}
