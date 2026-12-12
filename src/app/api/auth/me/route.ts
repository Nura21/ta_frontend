import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/server/jwtAuth";

export async function GET(request: Request) {
  const auth = requireAuthUser(request);
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    success: true,
    code: "AUTH_ME_SUCCESS",
    message: "Authenticated profile retrieved.",
    data: {
      id: auth.user.id,
      name: auth.user.name,
      email: auth.user.email,
      created_at: auth.user.created_at,
      updated_at: auth.user.updated_at,
    },
  });
}
