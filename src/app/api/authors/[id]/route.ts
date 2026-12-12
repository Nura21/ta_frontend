import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/sqliteDb";
import { requireAuthUser, validationErrorResponse } from "@/lib/server/jwtAuth";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const authorId = Number(id);
  const db = getDb();
  const row = db
    .prepare(
      `SELECT a.id, a.name, a.bio, a.created_at, a.updated_at, COUNT(b.id) as books_count
       FROM ta_mtr_authors a
       LEFT JOIN ta_trs_books b ON b.author_id = a.id
       WHERE a.id = ?
       GROUP BY a.id`
    )
    .get(authorId);

  if (!row) {
    return NextResponse.json(
      { success: false, code: "NOT_FOUND", message: "Author not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    code: "AUTHOR_RETRIEVED",
    message: "Author retrieved successfully.",
    data: row,
  });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const authorId = Number(id);
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM ta_mtr_authors WHERE id = ?")
    .get(authorId);

  if (!existing) {
    return NextResponse.json(
      { success: false, code: "NOT_FOUND", message: "Author not found." },
      { status: 404 }
    );
  }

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

  const now = new Date().toISOString();
  db.prepare(
    "UPDATE ta_mtr_authors SET name = ?, bio = ?, updated_at = ? WHERE id = ?"
  ).run(name, bio, now, authorId);

  const updated = db
    .prepare(
      `SELECT a.id, a.name, a.bio, a.created_at, a.updated_at, COUNT(b.id) as books_count
       FROM ta_mtr_authors a
       LEFT JOIN ta_trs_books b ON b.author_id = a.id
       WHERE a.id = ?
       GROUP BY a.id`
    )
    .get(authorId);

  return NextResponse.json({
    success: true,
    code: "AUTHOR_UPDATED",
    message: "Master author transfigured successfully.",
    data: updated,
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const authorId = Number(id);
  const db = getDb();

  const existing = db
    .prepare("SELECT id, name FROM ta_mtr_authors WHERE id = ?")
    .get(authorId) as { id: number; name: string } | undefined;

  if (!existing) {
    return NextResponse.json(
      { success: false, code: "NOT_FOUND", message: "Author not found." },
      { status: 404 }
    );
  }

  // Strict 1:N Protego Guard (HTTP 409 Conflict)
  const linked = db
    .prepare("SELECT COUNT(*) as count FROM ta_trs_books WHERE author_id = ?")
    .get(authorId) as { count: number };

  if (linked.count > 0) {
    return NextResponse.json(
      {
        success: false,
        code: "CONFLICT",
        message: `Protego! Cannot banish "${existing.name}" because ${linked.count} spellbook(s) are still linked.`,
      },
      { status: 409 }
    );
  }

  db.prepare("DELETE FROM ta_mtr_authors WHERE id = ?").run(authorId);

  return NextResponse.json({
    success: true,
    code: "AUTHOR_DELETED",
    message: "Master author banished successfully.",
    data: null,
  });
}
