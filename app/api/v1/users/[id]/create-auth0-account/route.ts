import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import {
  getAuth0ManagementToken,
  parseAuth0Error,
} from "@/lib/auth0-management";

const AUTH0_ISSUER = process.env.AUTH0_ISSUER ?? "https://prisma-core.us.auth0.com";

/** Genera una contraseña aleatoria que cumple reglas típicas de Auth0 (longitud y caracteres). */
function generateTemporaryPassword(): string {
  const lower = "abcdefghijkmnpqrstuvwxyz";
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const special = "!@#$%&*";
  const pick = (s: string, n: number) =>
    Array.from({ length: n }, () => s[randomInt(0, s.length)]).join("");
  return [
    pick(lower, 4),
    pick(upper, 2),
    pick(digits, 3),
    pick(special, 1),
    pick(lower + upper + digits, 6),
  ]
    .sort(() => randomInt(-1, 2))
    .join("");
}

/**
 * Crea un usuario en Auth0 (Management API v2) con connection Username-Password-Authentication.
 * Auth0 exige "password" en esta conexión. Usamos una contraseña temporal; el usuario debe
 * usar "¿Olvidaste tu contraseña?" para establecer la suya.
 * Devuelve el user_id de Auth0 (ej. auth0|xxx).
 */
async function createAuth0User(accessToken: string, email: string, name: string | null): Promise<string> {
  const password = generateTemporaryPassword();
  const res = await fetch(`${AUTH0_ISSUER}/api/v2/users`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      connection: "Username-Password-Authentication",
      email,
      name: name ?? email,
      password,
      email_verified: true,
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    const msg = parseAuth0Error(res.status, text);
    throw new Error(`Auth0 crear usuario: ${msg}`);
  }
  let data: { user_id?: string };
  try {
    data = JSON.parse(text) as { user_id?: string };
  } catch {
    throw new Error("Auth0 create user response inválida");
  }
  if (!data.user_id) throw new Error("Auth0 create user response sin user_id");
  return data.user_id;
}

/**
 * POST /api/v1/users/[id]/create-auth0-account
 * Crea la cuenta del usuario en Auth0 y actualiza auth0Id en BD.
 * Requiere sesión. La app de Auth0 debe tener permiso create:users en el Management API.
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
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }
    if (user.auth0Id) {
      return NextResponse.json(
        { error: "El usuario ya tiene cuenta en Auth0" },
        { status: 400 }
      );
    }
    if (!user.email?.trim()) {
      return NextResponse.json(
        { error: "El usuario no tiene email; necesario para crear cuenta Auth0" },
        { status: 400 }
      );
    }
    const accessToken = await getAuth0ManagementToken();
    const auth0UserId = await createAuth0User(
      accessToken,
      user.email.trim(),
      user.name
    );
    await prisma.user.update({
      where: { id },
      data: { auth0Id: auth0UserId, updatedById: auditUserId },
    });
    return NextResponse.json({
      ok: true,
      auth0Id: auth0UserId,
      message:
        "Cuenta Auth0 creada. El usuario puede usar «¿Olvidaste tu contraseña?» en el login para establecer su contraseña e iniciar sesión.",
    });
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : "Error al crear cuenta Auth0";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
