import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/sqliteDb";
import { requireAuthUser, validationErrorResponse } from "@/lib/server/jwtAuth";

interface JoinedBookRow {
  id: number;
  title: string;
  isbn: string;
  published_year: number;
  description: string | null;
  author_id: number;
  publisher_id: number;
  created_at: string;
  updated_at: string;
  author_name: string | null;
  author_bio: string | null;
  publisher_name: string | null;
  publisher_address: string | null;
}

function serializeBook(row: JoinedBookRow) {
  return {
    id: row.id,
    title: row.title,
    isbn: row.isbn,
    published_year: row.published_year,
    description: row.description,
    author_id: row.author_id,
    publisher_id: row.publisher_id,
    author: row.author_name
      ? { id: row.author_id, name: row.author_name, bio: row.author_bio }
      : null,
    publisher: row.publisher_name
      ? {
          id: row.publisher_id,
          name: row.publisher_name,
          address: row.publisher_address,
        }
      : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const ALLOWED_SORT: Record<string, string> = {
  created_at: "b.created_at",
  title: "b.title",
  published_year: "b.published_year",
  id: "b.id",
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
  const authorId = searchParams.get("author_id");
  const publisherId = searchParams.get("publisher_id");
  const sortByParam = searchParams.get("sort_by") || "created_at";
  const sortOrder =
    (searchParams.get("sort_order") || "desc").toLowerCase() === "asc"
      ? "ASC"
      : "DESC";
  const sortCol = ALLOWED_SORT[sortByParam] || "b.created_at";

  const whereClauses: string[] = [];
  const params: Array<string | number> = [];

  if (search) {
    whereClauses.push("(lower(b.title) LIKE ? OR lower(b.isbn) LIKE ?)");
    const pattern = `%${search.toLowerCase()}%`;
    params.push(pattern, pattern);
  }
  if (authorId && !Number.isNaN(Number(authorId))) {
    whereClauses.push("b.author_id = ?");
    params.push(Number(authorId));
  }
  if (publisherId && !Number.isNaN(Number(publisherId))) {
    whereClauses.push("b.publisher_id = ?");
    params.push(Number(publisherId));
  }

  const whereSql =
    whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

  const db = getDb();
  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM ta_trs_books b ${whereSql}`)
    .get(...params) as { total: number };

  const total = countRow.total;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const offset = (page - 1) * perPage;

  const rows = db
    .prepare(
      `SELECT
        b.id, b.title, b.isbn, b.published_year, b.description,
        b.author_id, b.publisher_id, b.created_at, b.updated_at,
        a.name as author_name, a.bio as author_bio,
        p.name as publisher_name, p.address as publisher_address
      FROM ta_trs_books b
      LEFT JOIN ta_mtr_authors a ON a.id = b.author_id
      LEFT JOIN ta_mtr_publishers p ON p.id = b.publisher_id
      ${whereSql}
      ORDER BY ${sortCol} ${sortOrder}, b.id DESC
      LIMIT ? OFFSET ?`
    )
    .all(...params, perPage, offset) as unknown as JoinedBookRow[];

  return NextResponse.json({
    success: true,
    code: "BOOKS_RETRIEVED",
    message: "Books retrieved successfully.",
    data: rows.map(serializeBook),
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
    return validationErrorResponse({ title: ["Invalid JSON payload."] });
  }

  const title = String(body.title ?? "").trim();
  const isbn = String(body.isbn ?? "").trim();
  const publishedYear = Number(body.published_year);
  const authorId = Number(body.author_id);
  const publisherId = Number(body.publisher_id);
  const description =
    body.description === null || body.description === undefined
      ? null
      : String(body.description).trim() || null;

  const errors: Record<string, string[]> = {};
  if (!title) errors.title = ["The title field is required."];
  if (!isbn) errors.isbn = ["The isbn field is required."];
  if (!Number.isInteger(publishedYear) || publishedYear < 1450) {
    errors.published_year = ["The published year field must be a valid year."];
  }
  if (!Number.isInteger(authorId) || authorId <= 0) {
    errors.author_id = ["The selected author is invalid."];
  }
  if (!Number.isInteger(publisherId) || publisherId <= 0) {
    errors.publisher_id = ["The selected publisher is invalid."];
  }

  const db = getDb();
  if (!errors.isbn) {
    const dup = db
      .prepare("SELECT id FROM ta_trs_books WHERE lower(isbn) = ?")
      .get(isbn.toLowerCase());
    if (dup) {
      errors.isbn = ["The isbn has already been taken."];
    }
  }
  if (!errors.author_id) {
    const authorExists = db
      .prepare("SELECT id FROM ta_mtr_authors WHERE id = ?")
      .get(authorId);
    if (!authorExists) {
      errors.author_id = ["The selected author does not exist."];
    }
  }
  if (!errors.publisher_id) {
    const pubExists = db
      .prepare("SELECT id FROM ta_mtr_publishers WHERE id = ?")
      .get(publisherId);
    if (!pubExists) {
      errors.publisher_id = ["The selected publisher does not exist."];
    }
  }

  if (Object.keys(errors).length > 0) {
    return validationErrorResponse(errors);
  }

  const now = new Date().toISOString();
  const inserted = db
    .prepare(
      `INSERT INTO ta_trs_books
        (title, isbn, published_year, description, author_id, publisher_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      title,
      isbn,
      publishedYear,
      description,
      authorId,
      publisherId,
      now,
      now
    );

  const created = db
    .prepare(
      `SELECT
        b.id, b.title, b.isbn, b.published_year, b.description,
        b.author_id, b.publisher_id, b.created_at, b.updated_at,
        a.name as author_name, a.bio as author_bio,
        p.name as publisher_name, p.address as publisher_address
      FROM ta_trs_books b
      LEFT JOIN ta_mtr_authors a ON a.id = b.author_id
      LEFT JOIN ta_mtr_publishers p ON p.id = b.publisher_id
      WHERE b.id = ?`
    )
    .get(Number(inserted.lastInsertRowid)) as unknown as JoinedBookRow;

  return NextResponse.json(
    {
      success: true,
      code: "BOOK_CREATED",
      message: "Spellbook inscribed successfully.",
      data: serializeBook(created),
    },
    { status: 201 }
  );
}
