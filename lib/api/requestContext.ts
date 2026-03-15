/**
 * Extrae ip y userAgent de la request (Next.js) para audit.
 */

import type { NextRequest } from "next/server";

export function getRequestContext(request: NextRequest): {
  ip: string | null;
  userAgent: string | null;
} {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    null;
  const userAgent = request.headers.get("user-agent") ?? null;
  return { ip, userAgent };
}
