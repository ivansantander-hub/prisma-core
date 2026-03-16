# Documentación de prisma-core-v2

Documentación del sistema de entidades genéricas, del comando **sync** y de los generadores (backend, registro, sidebar).

## Índice

| Documento | Contenido |
|-----------|-----------|
| [00-overview.md](00-overview.md) | Visión general: qué hace el sistema, flujo schema → config → sync → UI. |
| [01-sync.md](01-sync.md) | Comando **sync**: uso, orden de ejecución, requisitos. |
| [02-sync-config.md](02-sync-config.md) | Referencia de **prisma-core.sync.config.json** (campos por entidad). |
| [03-generators.md](03-generators.md) | Referencia de los **tres generadores** (entradas, salidas, comportamiento). |
| [04-how-to-add-entity.md](04-how-to-add-entity.md) | Cómo **añadir una nueva entidad** (schema, config, sync, comprobaciones). |

## Comando principal

Para generar backend, registro y navegación desde el schema y la configuración:

```bash
pnpm sync
```

Ver [01-sync.md](01-sync.md) para opciones (`entityKey`, `--force`) y [04-how-to-add-entity.md](04-how-to-add-entity.md) para añadir una entidad desde cero.
