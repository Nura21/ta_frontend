import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/sqliteDb";
import { requireAuthUser, validationErrorResponse } from "@/lib/server/jwtAuth";

const ALLOWED_SORT: Record<string, string> = {
  created_at: "p.created_at",
  name: "p.name",
  id: "p.id",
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
  const sortCol = ALLOWED_SORT[sortByParam] || "p.created_at";

  const whereSql = search
    ? "WHERE lower(p.name) LIKE ? OR lower(COALESCE(p.address, '')) LIKE ?"
    : "";
  const params = search
    ? [`%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`]
    : [];

  const db = getDb();
  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM ta_mtr_publishers p ${whereSql}`)
    .get(...params) as { total: number };

  const total = countRow.total;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const offset = (page - 1) * perPage;

  const rows = db
    .prepare(
      `SELECT
        p.id, p.name, p.address, p.created_at, p.updated_at,
        COUNT(b.id) as books_count
      FROM ta_mtr_publishers p
      LEFT JOIN ta_trs_books b ON b.publisher_id = p.id
      ${whereSql}
      GROUP BY p.id
      ORDER BY ${sortCol} ${sortOrder}, p.id DESC
      LIMIT ? OFFSET ?`
    )
    .all(...params, perPage, offset);

  return NextResponse.json({
    success: true,
    code: "PUBLISHERS_RETRIEVED",
    message: "Publishers retrieved successfully.",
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
  const address =
    body.address === null || body.address === undefined
      ? null
      : String(body.address).trim() || null;

  if (!name || name.length < 2) {
    return validationErrorResponse({
      name: ["The name field must be at least 2 characters."],
    });
  }

  const db = getDb();
  const now = new Date().toISOString();
  const inserted = db
    .prepare(
      `INSERT INTO ta_mtr_publishers (name, address, created_at, updated_at)
       VALUES (?, ?, ?, ?)`
    )
    .run(name, address, now, now);

  const created = db
    .prepare(
      `SELECT id, name, address, created_at, updated_at, 0 as books_count
       FROM ta_mtr_publishers WHERE id = ?`
    )
    .get(Number(inserted.lastInsertRowid));

  return NextResponse.json(
    {
      success: true,
      code: "PUBLISHER_CREATED",
      message: "Publishing house chartered successfully.",
      data: created,
    },
    { status: 201 }
  );
}
