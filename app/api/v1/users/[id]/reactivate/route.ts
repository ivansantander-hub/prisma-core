import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { runInTransaction } from "@/lib/db/transaction";
import { restoreUser } from "@/lib/db/users";
import { getRequestContext } from "@/lib/api/requestContext";
import { getSessionUserId } from "@/lib/auth";
import { unblockAuth0User } from "@/lib/auth0-management";

/**
 * POST /api/v1/users/[id]/reactivate
 * Reactiva un usuario eliminado (deleted=false) y lo desbloquea en Auth0 si tiene auth0Id.
 * Requiere sesión.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auditUserId = await getSessionUserId(request);
    if (!auditUserId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    const { id } = await params;
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }
    if (!existing.deleted) {
      return NextResponse.json(
        { error: "El usuario no está eliminado" },
        { status: 400 }
      );
    }
    const { ip, userAgent } = getRequestContext(request);
    const user = await runInTransaction((tx) =>
      restoreUser(tx, id, {
        auditUserId,
        ip: ip ?? undefined,
        userAgent: userAgent ?? undefined,
      })
    );
    if (user.auth0Id) {
      try {
        await unblockAuth0User(user.auth0Id);
      } catch (e) {
        console.error("Auth0 unblock on reactivate:", e);
        return NextResponse.json(
          {
            error:
              e instanceof Error
                ? e.message
                : "Usuario reactivado en la app pero no se pudo desbloquear en Auth0. Revisa AUTH0_M2M_* y scope update:users.",
          },
          { status: 500 }
        );
      }
    }
    return NextResponse.json({
      ...user,
      message: "Usuario reactivado" + (user.auth0Id ? " y desbloqueado en Auth0." : "."),
    });
  } catch (e) {
    console.error(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    const message = e instanceof Error ? e.message : "Error al reactivar usuario";
    if (code === "P2025") {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }
    if (message.includes("not deleted")) {
      return NextResponse.json({ error: "El usuario no está eliminado" }, { status: 400 });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
