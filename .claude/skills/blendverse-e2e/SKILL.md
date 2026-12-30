---
name: blendverse-e2e
description: Tests end to end con Playwright en Blendverse (carpeta e2e, API tRPC simulada con page.route, HashRouter, cuándo conviene un e2e y cuándo un spec de Vitest). Usar al escribir o correr tests e2e o al cambiar un flujo que ya tiene uno.
---

# Tests end to end (Playwright)

## Cómo está armado

- Config en `playwright.config.ts`: tests en `e2e/`, solo Chromium, `baseURL` con el puerto de la app del producto.
- Playwright levanta **solo el app** (`pnpm app:dev`). El server no corre: toda llamada a la API se simula en el test.
- Referencia real: `e2e/auth/login.spec.ts`.

## Cuándo escribir uno

Un e2e cubre un flujo completo que cruza pantallas: entrar, navegar, completar un formulario y ver el resultado. Las reglas de negocio, los estados de una pantalla y los errores de un hook se prueban con Vitest (skill `blendverse-tests`), que es más rápido y más preciso.

- Flujo nuevo crítico (login, un alta de punta a punta, un cierre de operación): definir en el plan si lleva e2e.
- Cambio en un flujo que ya tiene e2e: actualizarlo en la misma tarea.

## Convenciones

- Ubicación: `e2e/[dominio]/[flujo].spec.ts`. Solo archivos `.ts`; no se commitea JavaScript compilado.
- **API simulada** con `page.route('**/api/**', ...)`. El cliente usa `httpLink`, así que cada procedure es una request a `/api/<router>.<procedure>`:
  - Éxito: `{ result: { data: <valor> } }`.
  - Error: `{ error: { message, code, data: { code: 'UNAUTHORIZED', httpStatus: 401, path: 'auth.login' } } }` con el status HTTP que corresponde.
  - La ruta termina con una respuesta por defecto (`{ result: { data: null } }`) para lo que el test no simula.
- Las respuestas simuladas respetan el contrato real del procedure. Si el contrato cambia, el e2e cambia con él.
- **Rutas**: el app usa `HashRouter`. Navegar con `page.goto('/#/ruta')` y verificar con `toHaveURL(/#\/ruta$/)`.
- **Estado limpio** en `beforeEach`: `context.clearCookies()` y vaciar `localStorage` y `sessionStorage` con `addInitScript`.
- **Selectores** por lo que ve el usuario: `getByRole`, `getByLabel`, `getByText`. Nada de clases CSS ni ids internos.
- Un test por comportamiento, con el camino feliz y al menos un error del flujo.
- Sin esperas fijas (`waitForTimeout`): usar los `expect` de Playwright, que reintentan solos.
- Datos de prueba inventados. Nunca usuarios, mails o contraseñas reales.

## Correr

```bash
pnpm test:e2e
pnpm exec playwright test e2e/auth/login.spec.ts
```

Si falta el navegador de Playwright, pedirle al usuario que lo instale (`pnpm exec playwright install chromium`); es una descarga y la decide él.

Los e2e no forman parte del QA de cada tarea. Se corren cuando el cambio toca un flujo que tiene e2e o cuando el plan incluye uno nuevo, y el resultado va en el reporte.
