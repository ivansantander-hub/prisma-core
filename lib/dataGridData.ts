/**
 * Datos y lógica compartida para el API del DataGrid (GET data y export).
 */

export interface DemoRow {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

const ROLES = ["Admin", "Editor", "Viewer", "Guest"];

export function getMockRows(): DemoRow[] {
  const rows: DemoRow[] = [];
  for (let i = 1; i <= 200; i++) {
    rows.push({
      id: `id-${i}`,
      name: `Usuario ${i}`,
      email: `user${i}@example.com`,
      role: ROLES[i % ROLES.length],
      createdAt: new Date(Date.now() - i * 86400000).toISOString(),
    });
  }
  return rows;
}

export function applySearchFilterSort(
  rows: DemoRow[],
  search: string,
  filterParam: string | null,
  sortParam: string | null
): DemoRow[] {
  let result = [...rows];

  if (search) {
    const s = search.trim().toLowerCase();
    result = result.filter(
      (r) =>
        r.name.toLowerCase().includes(s) ||
        r.email.toLowerCase().includes(s) ||
        r.role.toLowerCase().includes(s)
    );
  }

  if (filterParam) {
    try {
      const items = JSON.parse(filterParam) as Array<{
        field: string;
        operator: string;
        value?: unknown;
      }>;
      for (const item of items) {
        if (item.value == null || item.value === "") continue;
        const v = String(item.value).toLowerCase();
        result = result.filter((r) => {
          const cell = (r as unknown as Record<string, unknown>)[item.field];
          const cellStr = cell != null ? String(cell).toLowerCase() : "";
          if (item.operator === "contains") return cellStr.includes(v);
          if (item.operator === "equals") return cellStr === v;
          if (item.operator === "startsWith") return cellStr.startsWith(v);
          return true;
        });
      }
    } catch {
      // ignore invalid filter JSON
    }
  }

  if (sortParam) {
    try {
      const sortItems = JSON.parse(sortParam) as Array<{
        field: string;
        sort: "asc" | "desc";
      }>;
      for (const { field, sort } of sortItems.reverse()) {
        result.sort((a, b) => {
          const va = (a as unknown as Record<string, unknown>)[field];
          const vb = (b as unknown as Record<string, unknown>)[field];
          const cmp =
            va === vb
              ? 0
              : String(va).localeCompare(String(vb), undefined, { numeric: true });
          return sort === "asc" ? cmp : -cmp;
        });
      }
    } catch {
      // ignore invalid sort JSON
    }
  }

  return result;
}
