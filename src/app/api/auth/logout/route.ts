import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/sqliteDb";
import { requireAuthUser } from "@/lib/server/jwtAuth";

export async function POST(request: Request) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    "INSERT OR IGNORE INTO ta_trs_revoked_tokens (jti, revoked_at) VALUES (?, ?)"
  ).run(auth.claims.jti, now);

  return NextResponse.json({
    success: true,
    code: "LOGOUT_SUCCESS",
    message: "Mischief Managed — session sealed.",
    data: null,
  });
}
