/**
 * Helpers para Auth0 Management API (token M2M, bloquear/desbloquear usuarios).
 * La app M2M en Auth0 debe tener scopes: create:users, update:users.
 */

const AUTH0_ISSUER = process.env.AUTH0_ISSUER ?? "https://prisma-core.us.auth0.com";
const AUTH0_AUDIENCE = process.env.AUTH0_AUDIENCE ?? `${AUTH0_ISSUER}/api/v2/`;

export const AUTH0_M2M_HINT =
  " Crea una aplicación Machine-to-Machine en Auth0 Dashboard → Applications → Create Application → Machine to Machine; autoriza 'Auth0 Management API' con scopes create:users y update:users; luego define AUTH0_M2M_CLIENT_ID y AUTH0_M2M_CLIENT_SECRET en .env.";

export function parseAuth0Error(status: number, body: string): string {
  try {
    const json = JSON.parse(body) as { error?: string; error_description?: string };
    const desc = json.error_description ?? json.error ?? body;
    const msg = typeof desc === "string" ? desc : JSON.stringify(desc);
    if (
      status === 403 ||
      status === 401 ||
      /client_credentials|grant_type|access_denied|insufficient_scope/i.test(msg)
    ) {
      return `${msg}.${AUTH0_M2M_HINT}`;
    }
    return msg;
  } catch {
    return body || `Auth0 error ${status}`;
  }
}

/**
 * Obtiene un token de acceso para Auth0 Management API (client credentials).
 */
export async function getAuth0ManagementToken(): Promise<string> {
  const clientId = process.env.AUTH0_M2M_CLIENT_ID;
  const clientSecret = process.env.AUTH0_M2M_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Faltan AUTH0_M2M_CLIENT_ID y AUTH0_M2M_CLIENT_SECRET en .env." + AUTH0_M2M_HINT);
  }
  const res = await fetch(`${AUTH0_ISSUER}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
      audience: AUTH0_AUDIENCE,
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseAuth0Error(res.status, text));
  }
  let data: { access_token?: string };
  try {
    data = JSON.parse(text) as { access_token?: string };
  } catch {
    throw new Error("Auth0 token response inválida");
  }
  if (!data.access_token) throw new Error("Auth0 token response sin access_token");
  return data.access_token;
}

/**
 * Bloquea un usuario en Auth0 (PATCH /api/v2/users/:id con blocked: true).
 * @param auth0UserId - ID del usuario en Auth0 (ej. auth0|xxx).
 */
export async function blockAuth0User(auth0UserId: string): Promise<void> {
  const token = await getAuth0ManagementToken();
  const res = await fetch(`${AUTH0_ISSUER}/api/v2/users/${encodeURIComponent(auth0UserId)}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ blocked: true }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Auth0 bloquear usuario: ${parseAuth0Error(res.status, text)}`);
  }
}

/**
 * Desbloquea un usuario en Auth0 (PATCH /api/v2/users/:id con blocked: false).
 * @param auth0UserId - ID del usuario en Auth0 (ej. auth0|xxx).
 */
export async function unblockAuth0User(auth0UserId: string): Promise<void> {
  const token = await getAuth0ManagementToken();
  const res = await fetch(`${AUTH0_ISSUER}/api/v2/users/${encodeURIComponent(auth0UserId)}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ blocked: false }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Auth0 desbloquear usuario: ${parseAuth0Error(res.status, text)}`);
  }
}

/**
 * Actualiza perfil del usuario en Auth0 (email, name).
 * Útil cuando se edita el usuario en la app y tiene cuenta Auth0.
 * @param auth0UserId - ID del usuario en Auth0 (ej. auth0|xxx).
 */
export async function updateAuth0User(
  auth0UserId: string,
  patch: { email?: string; name?: string | null }
): Promise<void> {
  const body: { email?: string; name?: string; email_verified?: boolean } = {};
  if (patch.email !== undefined) {
    body.email = patch.email.trim();
    body.email_verified = false;
  }
  if (patch.name !== undefined) {
    body.name = patch.name?.trim() ?? patch.name ?? "";
  }
  if (Object.keys(body).length === 0) return;
  const token = await getAuth0ManagementToken();
  const res = await fetch(`${AUTH0_ISSUER}/api/v2/users/${encodeURIComponent(auth0UserId)}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Auth0 actualizar usuario: ${parseAuth0Error(res.status, text)}`);
  }
}
