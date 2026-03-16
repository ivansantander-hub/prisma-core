/**
 * Helper para obtener el userId de la sesión (id de la tabla User en nuestra BD).
 * Usar en Route Handlers y Server Actions que necesiten auditUserId.
 *
 * En Route Handlers (app/api/...) se debe pasar el request. Se obtiene la sesión
 * llamando al endpoint /api/auth/session con la cookie del request (mismo flujo que el cliente).
 * Sin request (Server Components, Server Actions) se usa auth().
 */
import type { NextRequest } from "next/server";
import { auth } from "@/auth";

async function getSessionUserIdFromRequest(request: NextRequest): Promise<string | null> {
  const cookie = request.headers.get("cookie") ?? "";
  if (!cookie) return null;
  const baseUrl =
    process.env.AUTH_URL ??
    process.env.NEXTAUTH_URL ??
    (request.nextUrl ? `${request.nextUrl.origin}` : null) ??
    "http://localhost:3000";
  try {
    const res = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { cookie },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const session = (await res.json()) as { user?: { id?: string; email?: string } } | null;
    const id = session?.user && "id" in session.user ? session.user.id : null;
    if (id && typeof id === "string") return id;
    const email = session?.user?.email;
    if (email && typeof email === "string") {
      const { prisma } = await import("@/lib/db");
      const user = await prisma.user.findFirst({
        where: { email: email.toLowerCase().trim(), deleted: false },
        select: { id: true },
      });
      return user?.id ?? null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSessionUserId(request?: NextRequest): Promise<string | null> {
  if (request) {
    return getSessionUserIdFromRequest(request);
  }
  const session = await auth();
  const id = session?.user && "id" in session.user ? (session.user as { id?: string }).id : null;
  return id ?? null;
}
