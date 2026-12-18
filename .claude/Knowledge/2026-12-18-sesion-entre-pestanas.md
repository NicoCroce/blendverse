---
fecha: 2026-12-18
area: app
tags: [sesion, login, logout, pestañas, localStorage, web-locks, indexeddb]
---

# La cookie de sesión es de todo el navegador, pero los datos son de cada pestaña

**Contexto:** una pestaña mostraba el nombre de un usuario con datos de otro.

**Causa:** la cookie `httpOnly` se comparte entre pestañas. La memoria de TanStack Query no, y todas escriben en la misma clave de IndexedDB. Si en una pestaña cambia el usuario, las demás siguen mostrando y guardando lo del anterior, pero sus pedidos van con la cookie nueva.

**Solución:** la marca `logged` de `localStorage` guarda `{ id, userId }` de la sesión vigente y cada pestaña recuerda de qué sesión son sus datos (`Application/Helpers/session.ts`). Cambiar la marca dispara el evento `storage` en las demás, que borran y recargan (`Infrastructure/Services/session.ts`).

**Cómo aplicarlo:**

- Abrir y cerrar la sesión solo con `openSession` y `closeSessionAndReload`. No tocar la marca a mano.
- `openSession` guarda los datos del usuario **antes** de escribir la marca: las otras pestañas recargan apenas cambia y los necesitan.
- Lo que se guarda en IndexedDB lleva su sesión. Al restaurar se descarta si es de otra.
- Para saber si hay otra pestaña usando la sesión se usan Web Locks y no un mensaje: una pestaña suspendida no contesta. Requiere HTTPS o `localhost`.
- `window.location.pathname` es siempre `/` con `HashRouter`: el redirect al login por 401 de `clientApi.ts` nunca se activa. Está pendiente.

**Evidencia:** `e2e/auth/sesion-entre-pestanas.spec.ts`.
