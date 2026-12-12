import { NextResponse } from "next/server";

function getLaravelUpUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  const base = raw ? raw.replace(/\/+$/, "") : "http://127.0.0.1:8000/api";

  const isLocalTarget = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(
    base
  );

  // On Vercel, localhost/127.0.0.1 cannot be reached — immediately use built-in SQLite
  if (process.env.VERCEL === "1" && isLocalTarget) {
    return null;
  }

  // Strip trailing /api to get Laravel's built-in /up health endpoint
  const originBase = base.replace(/\/api$/i, "");
  return `${originBase}/up`;
}

export async function GET(request: Request) {
  // Touch request.url so Next.js 16 Cache Components treats this as request-time dynamic
  void request.url;

  const probeUrl = getLaravelUpUrl();
  if (!probeUrl) {
    return NextResponse.json({
      success: true,
      mode: "sqlite",
      laravelUp: false,
      probeUrl: null,
    });
  }

  try {
    const res = await fetch(probeUrl, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });

    if (res.ok) {
      return NextResponse.json({
        success: true,
        mode: "laravel",
        laravelUp: true,
        probeUrl,
      });
    }
  } catch {
    // Laravel /up unreachable -> fall through to sqlite mode
  }

  return NextResponse.json({
    success: true,
    mode: "sqlite",
    laravelUp: false,
    probeUrl,
  });
}
