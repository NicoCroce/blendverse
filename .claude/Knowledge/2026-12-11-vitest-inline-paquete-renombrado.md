---
fecha: 2026-12-11
area: app
tags: [vitest, blendverse-web, ERR_UNSUPPORTED_DIR_IMPORT, server.deps.inline]
---

# Al renombrar un paquete hay que actualizar el `inline` de Vitest

**Contexto:** el design system pasó de `@macrosistemassa/design` a `@macrosistemassa/blendverse-web` (alias `@blendverse/web`) y se instaló la versión 0.3.0 desde el registro.

**Síntoma:** 8 archivos de specs del app no cargaban, con `ERR_UNSUPPORTED_DIR_IMPORT` sobre `dist/Layout` del paquete. Los demás tests pasaban.

**Causa:** `packages/app/vitest.config.ts` tiene una expresión regular en `server.deps.inline` que le indica a Vitest qué dependencias transformar. Buscaba `design` en la ruta. Con el nombre nuevo no coincidía, así que Node cargaba el paquete sin transformar y fallaba en sus imports de carpetas.

**Solución:** la expresión regular ahora coincide con los dos nombres: `/@blendverse[\\/+]web|@macrosistemassa[\\/+]blendverse-web/`.

**Cómo aplicarlo:** si se renombra o se agrega un paquete propio que se publica sin empaquetar (imports de carpetas, CSS), revisar `server.deps.inline` en el `vitest.config.ts` de cada app que lo consume. El typecheck y el build no detectan este error: solo aparece al correr los tests.

**Evidencia:** commit `da92d91`, `packages/app/vitest.config.ts:28`.
