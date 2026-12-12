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

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const bookId = Number(id);
  const db = getDb();
  const row = db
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
    .get(bookId) as unknown as JoinedBookRow | undefined;

  if (!row) {
    return NextResponse.json(
      { success: false, code: "NOT_FOUND", message: "Book not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    code: "BOOK_RETRIEVED",
    message: "Book retrieved successfully.",
    data: serializeBook(row),
  });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const bookId = Number(id);
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM ta_trs_books WHERE id = ?")
    .get(bookId);

  if (!existing) {
    return NextResponse.json(
      { success: false, code: "NOT_FOUND", message: "Book not found." },
      { status: 404 }
    );
  }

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

  if (!errors.isbn) {
    const dup = db
      .prepare("SELECT id FROM ta_trs_books WHERE lower(isbn) = ? AND id != ?")
      .get(isbn.toLowerCase(), bookId);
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
  db.prepare(
    `UPDATE ta_trs_books
     SET title = ?, isbn = ?, published_year = ?, description = ?, author_id = ?, publisher_id = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    title,
    isbn,
    publishedYear,
    description,
    authorId,
    publisherId,
    now,
    bookId
  );

  const updated = db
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
    .get(bookId) as unknown as JoinedBookRow;

  return NextResponse.json({
    success: true,
    code: "BOOK_UPDATED",
    message: "Spellbook transfigured successfully.",
    data: serializeBook(updated),
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const bookId = Number(id);
  const db = getDb();
  const result = db
    .prepare("DELETE FROM ta_trs_books WHERE id = ?")
    .run(bookId);

  if (result.changes === 0) {
    return NextResponse.json(
      { success: false, code: "NOT_FOUND", message: "Book not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    code: "BOOK_DELETED",
    message: "Spellbook banished from the vault.",
    data: null,
  });
}
