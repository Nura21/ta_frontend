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
  const publisherId = Number(id);
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.id, p.name, p.address, p.created_at, p.updated_at, COUNT(b.id) as books_count
       FROM ta_mtr_publishers p
       LEFT JOIN ta_trs_books b ON b.publisher_id = p.id
       WHERE p.id = ?
       GROUP BY p.id`
    )
    .get(publisherId);

  if (!row) {
    return NextResponse.json(
      { success: false, code: "NOT_FOUND", message: "Publisher not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    code: "PUBLISHER_RETRIEVED",
    message: "Publisher retrieved successfully.",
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
  const publisherId = Number(id);
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM ta_mtr_publishers WHERE id = ?")
    .get(publisherId);

  if (!existing) {
    return NextResponse.json(
      { success: false, code: "NOT_FOUND", message: "Publisher not found." },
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
  const address =
    body.address === null || body.address === undefined
      ? null
      : String(body.address).trim() || null;

  if (!name || name.length < 2) {
    return validationErrorResponse({
      name: ["The name field must be at least 2 characters."],
    });
  }

  const now = new Date().toISOString();
  db.prepare(
    "UPDATE ta_mtr_publishers SET name = ?, address = ?, updated_at = ? WHERE id = ?"
  ).run(name, address, now, publisherId);

  const updated = db
    .prepare(
      `SELECT p.id, p.name, p.address, p.created_at, p.updated_at, COUNT(b.id) as books_count
       FROM ta_mtr_publishers p
       LEFT JOIN ta_trs_books b ON b.publisher_id = p.id
       WHERE p.id = ?
       GROUP BY p.id`
    )
    .get(publisherId);

  return NextResponse.json({
    success: true,
    code: "PUBLISHER_UPDATED",
    message: "Publishing house transfigured successfully.",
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
  const publisherId = Number(id);
  const db = getDb();

  const existing = db
    .prepare("SELECT id, name FROM ta_mtr_publishers WHERE id = ?")
    .get(publisherId) as { id: number; name: string } | undefined;

  if (!existing) {
    return NextResponse.json(
      { success: false, code: "NOT_FOUND", message: "Publisher not found." },
      { status: 404 }
    );
  }

  // Strict 1:N Protego Guard (HTTP 409 Conflict)
  const linked = db
    .prepare(
      "SELECT COUNT(*) as count FROM ta_trs_books WHERE publisher_id = ?"
    )
    .get(publisherId) as { count: number };

  if (linked.count > 0) {
    return NextResponse.json(
      {
        success: false,
        code: "CONFLICT",
        message: `Protego! Cannot dissolve "${existing.name}" because ${linked.count} spellbook(s) are still linked.`,
      },
      { status: 409 }
    );
  }

  db.prepare("DELETE FROM ta_mtr_publishers WHERE id = ?").run(publisherId);

  return NextResponse.json({
    success: true,
    code: "PUBLISHER_DELETED",
    message: "Publishing house dissolved successfully.",
    data: null,
  });
}
