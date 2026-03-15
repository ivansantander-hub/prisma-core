#!/usr/bin/env node
/**
 * Prueba rápida de endpoints (ejecutar con el servidor en marcha: pnpm dev).
 * Uso: node scripts/test-api.mjs   o   BASE_URL=http://localhost:3000 node scripts/test-api.mjs
 */
const BASE = process.env.BASE_URL || "http://localhost:3000";

async function request(method, path, body) {
  const url = path.startsWith("http") ? path : `${BASE}${path}`;
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

function ok(name, cond) {
  console.log(cond ? `  \u2713 ${name}` : `  \u2717 ${name}`);
  return cond;
}

async function main() {
  console.log("Base URL:", BASE);
  console.log("");

  let passed = 0;
  let failed = 0;

  // Health
  try {
    const { status, data } = await request("GET", "/api/health");
    if (ok("GET /api/health (200 o 503 con mensaje)", status === 200 || status === 503)) {
      passed++;
      if (status === 503 && data?.error) console.log("    ->", data.error);
    } else failed++;
  } catch (e) {
    console.log("  \u2717 GET /api/health (error de red:", e.message, ")");
    failed++;
  }

  // Users list
  try {
    const { status, data } = await request("GET", "/api/v1/users?page=0&pageSize=25");
    const valid = status === 200 && data && Array.isArray(data.rows) && typeof data.rowCount === "number";
    if (ok("GET /api/v1/users (rows + rowCount)", valid)) passed++;
    else {
      failed++;
      if (data?.error) console.log("    ->", data.error);
    }
  } catch (e) {
    console.log("  \u2717 GET /api/v1/users", e.message);
    failed++;
  }

  // Audit logs list
  try {
    const { status, data } = await request("GET", "/api/v1/audit-logs?page=0&pageSize=25");
    const valid = status === 200 && data && Array.isArray(data.rows) && typeof data.rowCount === "number";
    if (ok("GET /api/v1/audit-logs (rows + rowCount)", valid)) passed++;
    else {
      failed++;
      if (data?.error) console.log("    ->", data.error);
    }
  } catch (e) {
    console.log("  \u2717 GET /api/v1/audit-logs", e.message);
    failed++;
  }

  // POST user (create)
  let createdId = null;
  try {
    const { status, data } = await request("POST", "/api/v1/users", {
      email: `test-${Date.now()}@example.com`,
      name: "Test API",
      role: "Viewer",
    });
    const valid = status === 201 && data && data.id;
    if (ok("POST /api/v1/users (crear)", valid)) {
      passed++;
      createdId = data?.id;
    } else {
      failed++;
      if (data?.error) console.log("    ->", data.error);
    }
  } catch (e) {
    console.log("  \u2717 POST /api/v1/users", e.message);
    failed++;
  }

  // GET user by id
  if (createdId) {
    try {
      const { status, data } = await request("GET", `/api/v1/users/${createdId}`);
      if (ok("GET /api/v1/users/:id", status === 200 && data?.id === createdId)) passed++;
      else {
        failed++;
        if (data?.error) console.log("    ->", data.error);
      }
    } catch (e) {
      console.log("  \u2717 GET /api/v1/users/:id", e.message);
      failed++;
    }

    // PATCH user
    try {
      const { status, data } = await request("PATCH", `/api/v1/users/${createdId}`, { name: "Test API Updated" });
      if (ok("PATCH /api/v1/users/:id", status === 200 && data?.id === createdId)) passed++;
      else {
        failed++;
        if (data?.error) console.log("    ->", data.error);
      }
    } catch (e) {
      console.log("  \u2717 PATCH /api/v1/users/:id", e.message);
      failed++;
    }

    // DELETE user
    try {
      const { status } = await request("DELETE", `/api/v1/users/${createdId}`);
      if (ok("DELETE /api/v1/users/:id", status === 200)) passed++;
      else failed++;
    } catch (e) {
      console.log("  \u2717 DELETE /api/v1/users/:id", e.message);
      failed++;
    }
  }

  // Export endpoints (solo comprobar que no 500 por DB)
  try {
    const { status } = await request("GET", "/api/v1/users/export");
    if (ok("GET /api/v1/users/export", status === 200 || status === 503)) passed++;
    else failed++;
  } catch (e) {
    console.log("  \u2717 GET /api/v1/users/export", e.message);
    failed++;
  }
  try {
    const { status } = await request("GET", "/api/v1/audit-logs/export");
    if (ok("GET /api/v1/audit-logs/export", status === 200 || status === 503)) passed++;
    else failed++;
  } catch (e) {
    console.log("  \u2717 GET /api/v1/audit-logs/export", e.message);
    failed++;
  }

  // Mock data (no DB)
  try {
    const { status, data } = await request("GET", "/api/data?page=0&pageSize=5");
    if (ok("GET /api/data (mock)", status === 200 && data && Array.isArray(data.rows))) passed++;
    else failed++;
  } catch (e) {
    console.log("  \u2717 GET /api/data", e.message);
    failed++;
  }

  console.log("");
  console.log(`Resultado: ${passed} pasaron, ${failed} fallaron.`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
