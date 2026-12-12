import { NextResponse } from "next/server";
import { getDb, hashPassword } from "@/lib/server/sqliteDb";
import { signJwt, validationErrorResponse } from "@/lib/server/jwtAuth";

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return validationErrorResponse({ name: ["Invalid JSON payload."] });
  }

  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const passwordConfirmation = String(body.password_confirmation ?? "");

  const errors: Record<string, string[]> = {};
  if (!name || name.length < 2) {
    errors.name = ["The name field must be at least 2 characters."];
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ["The email field must be a valid email address."];
  }
  if (!password || password.length < 8) {
    errors.password = ["The password field must be at least 8 characters."];
  }
  if (password !== passwordConfirmation) {
    errors.password_confirmation = [
      "The password field confirmation does not match.",
    ];
  }

  const db = getDb();
  if (!errors.email) {
    const existing = db
      .prepare("SELECT id FROM ta_mtr_users WHERE lower(email) = ?")
      .get(email);
    if (existing) {
      errors.email = ["The email has already been taken."];
    }
  }

  if (Object.keys(errors).length > 0) {
    return validationErrorResponse(errors);
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO ta_mtr_users (name, email, role, password_hash, created_at, updated_at)
       VALUES (?, ?, 'editor', ?, ?, ?)`
    )
    .run(name, email, hashPassword(password), now, now);

  const userId = Number(result.lastInsertRowid);
  const { token, expiresIn } = signJwt({ id: userId, email, name });

  return NextResponse.json(
    {
      success: true,
      code: "REGISTER_SUCCESS",
      message: "Account inscribed in the Great Library.",
      data: {
        access_token: token,
        token_type: "Bearer",
        expires_in: expiresIn,
        user: {
          id: userId,
          name,
          email,
          created_at: now,
          updated_at: now,
        },
      },
    },
    { status: 201 }
  );
}
