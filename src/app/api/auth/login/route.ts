import { NextResponse } from "next/server";
import { getDb, verifyPassword } from "@/lib/server/sqliteDb";
import {
  signJwt,
  validationErrorResponse,
  type DbUserRow,
} from "@/lib/server/jwtAuth";

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return validationErrorResponse({ email: ["Invalid JSON payload."] });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const errors: Record<string, string[]> = {};
  if (!email) errors.email = ["The email field is required."];
  if (!password) errors.password = ["The password field is required."];
  if (Object.keys(errors).length > 0) {
    return validationErrorResponse(errors);
  }

  const db = getDb();
  const user = db
    .prepare("SELECT * FROM ta_mtr_users WHERE lower(email) = ?")
    .get(email) as DbUserRow | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json(
      {
        success: false,
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      },
      { status: 401 }
    );
  }

  const { token, expiresIn } = signJwt({
    id: user.id,
    email: user.email,
    name: user.name,
  });

  return NextResponse.json({
    success: true,
    code: "LOGIN_SUCCESS",
    message: "Welcome back to the Great Library.",
    data: {
      access_token: token,
      token_type: "Bearer",
      expires_in: expiresIn,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
    },
  });
}
