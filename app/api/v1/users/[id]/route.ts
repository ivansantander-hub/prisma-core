import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { runInTransaction } from "@/lib/db/transaction";
import { updateUser, deleteUser } from "@/lib/db/users";
import { getRequestContext } from "@/lib/api/requestContext";
import { getSessionUserId } from "@/lib/auth";
import { blockAuth0User, updateAuth0User } from "@/lib/auth0-management";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }
    return NextResponse.json(user);
  } catch (e) {
    console.error(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    if (code === "P1003") {
      return NextResponse.json(
        { error: "Base de datos no disponible. Comprueba DATABASE_URL y que la DB exista (pnpm db:migrate)." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Error al obtener usuario" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { email, name, role } = body as { email?: string; name?: string; role?: string };
    const { ip, userAgent } = getRequestContext(request);
    const auditUserId = await getSessionUserId(request);
    const user = await runInTransaction((tx) =>
      updateUser(tx, id, { email, name, role }, { auditUserId: auditUserId ?? undefined, ip: ip ?? undefined, userAgent: userAgent ?? undefined })
    );
    if (user.auth0Id && (email !== undefined || name !== undefined)) {
      try {
        await updateAuth0User(user.auth0Id, {
          ...(email !== undefined && { email: user.email }),
          ...(name !== undefined && { name: user.name }),
        });
      } catch (e) {
        console.error("Auth0 update user after PATCH:", e);
        return NextResponse.json(
          {
            error:
              e instanceof Error
                ? e.message
                : "Usuario actualizado en la app pero no se pudo actualizar en Auth0. Revisa AUTH0_M2M_* y scope update:users.",
          },
          { status: 500 }
        );
      }
    }
    return NextResponse.json(user);
  } catch (e) {
    console.error(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    if (code === "P2025") {
      return NextResponse.json(
        { error: "Usuario no encontrado" },
        { status: 404 }
      );
    }
    if (code === "P1003") {
      return NextResponse.json(
        { error: "Base de datos no disponible. Comprueba DATABASE_URL y que la DB exista (pnpm db:migrate)." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Error al actualizar usuario" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { ip, userAgent } = getRequestContext(request);
    const auditUserId = await getSessionUserId(request);
    const user = await runInTransaction((tx) =>
      deleteUser(tx, id, { auditUserId: auditUserId ?? undefined, ip: ip ?? undefined, userAgent: userAgent ?? undefined })
    );
    if (user.auth0Id) {
      try {
        await blockAuth0User(user.auth0Id);
      } catch (e) {
        console.error("Auth0 block after delete:", e);
        return NextResponse.json(
          {
            error:
              e instanceof Error
                ? e.message
                : "Usuario eliminado en la app pero no se pudo bloquear en Auth0. Revisa AUTH0_M2M_* y scope update:users.",
          },
          { status: 500 }
        );
      }
    }
    return NextResponse.json(user);
  } catch (e) {
    console.error(e);
    const code = e && typeof e === "object" && "code" in e ? (e as { code: string }).code : null;
    if (code === "P2025") {
      return NextResponse.json(
        { error: "Usuario no encontrado" },
        { status: 404 }
      );
    }
    if (code === "P1003") {
      return NextResponse.json(
        { error: "Base de datos no disponible. Comprueba DATABASE_URL y que la DB exista (pnpm db:migrate)." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Error al eliminar usuario" },
      { status: 500 }
    );
  }
}
