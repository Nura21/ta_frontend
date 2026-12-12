import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/sqliteDb";

const JWT_SECRET =
  process.env.JWT_SECRET || "digital-book-sqlite-fallback-secret-key-2026";
const JWT_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export interface JwtClaims {
  sub: number;
  email: string;
  name: string;
  jti: string;
  iat: number;
  exp: number;
}

export interface DbUserRow {
  id: number;
  name: string;
  email: string;
  role: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, "base64").toString("utf8");
}

export function signJwt(user: { id: number; email: string; name: string }): {
  token: string;
  expiresIn: number;
  jti: string;
} {
  const nowSec = Math.floor(Date.now() / 1000);
  const jti = crypto.randomUUID();
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      jti,
      iat: nowSec,
      exp: nowSec + JWT_TTL_SECONDS,
    } satisfies JwtClaims)
  );
  const signature = base64UrlEncode(
    crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest()
  );

  return {
    token: `${header}.${payload}.${signature}`,
    expiresIn: JWT_TTL_SECONDS,
    jti,
  };
}

export function verifyJwt(token: string): JwtClaims | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;

  const expectedSig = base64UrlEncode(
    crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest()
  );

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const claims = JSON.parse(base64UrlDecode(payload)) as JwtClaims;
    if (!claims.exp || claims.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get("authorization") || "";
  if (!auth.toLowerCase().startsWith("bearer ")) {
    return null;
  }
  const token = auth.slice(7).trim();
  return token || null;
}

export function requireAuthUser(
  request: Request
):
  | { ok: true; user: Omit<DbUserRow, "password_hash">; claims: JwtClaims }
  | { ok: false; response: NextResponse } {
  const token = extractBearerToken(request);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          code: "UNAUTHENTICATED",
          message: "Unauthenticated. Please sign in to access the Great Library.",
        },
        { status: 401 }
      ),
    };
  }

  const claims = verifyJwt(token);
  if (!claims) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          code: "TOKEN_INVALID",
          message: "Invalid or expired library seal. Please sign in again.",
        },
        { status: 401 }
      ),
    };
  }

  const db = getDb();
  const revoked = db
    .prepare("SELECT id FROM ta_trs_revoked_tokens WHERE jti = ?")
    .get(claims.jti);
  if (revoked) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          code: "TOKEN_REVOKED",
          message: "Token has been revoked.",
        },
        { status: 401 }
      ),
    };
  }

  const row = db
    .prepare(
      "SELECT id, name, email, role, created_at, updated_at FROM ta_mtr_users WHERE id = ?"
    )
    .get(claims.sub) as Omit<DbUserRow, "password_hash"> | undefined;

  if (!row) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          code: "UNAUTHENTICATED",
          message: "User account not found.",
        },
        { status: 401 }
      ),
    };
  }

  return { ok: true, user: row, claims };
}

export function validationErrorResponse(
  errors: Record<string, string[]>,
  message = "The given data was invalid."
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      code: "VALIDATION_ERROR",
      message,
      errors,
    },
    { status: 422 }
  );
}
