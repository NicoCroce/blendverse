---
name: web-design-review
description: Auditar código de UI contra las Web Interface Guidelines (accesibilidad, formularios, foco, animaciones, tipografía, imágenes, rendimiento, navegación, contenido) y devolver hallazgos en formato archivo:línea. Usar al pedir "revisá la accesibilidad", "auditá esta pantalla", "chequeá buenas prácticas de UI/UX" o antes de cerrar una pantalla nueva. Es una auditoría, no un generador de diseño: para revisar la pantalla en el navegador, review-screen.
---

# Auditoría de UI (Web Interface Guidelines)

Reglas de [vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines)
(MIT), guardadas en `references/command.md` fijadas al commit
`434b7f91364665f2f733b310ec54809bf8f37937` (SHA-256
`d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`). **No se bajan de la red**: se
leen de ese archivo.

## Cómo se usa

1. Leer `references/command.md` entero.
2. Leer los archivos o el patrón que se pidió (si no se pidió ninguno, preguntar cuáles).
3. Contrastar cada archivo con las reglas y devolver los hallazgos en el formato que indica el
   archivo (`archivo:línea`, breve, sin relleno).

## Cómo se interpreta en el proyecto

- **Mandan las reglas del repo.** Si una regla de las guidelines contradice las reglas del app,
  `@blendverse/web` o el contrato de pantalla (`.claude/rules/pantallas.md`), gana el repo y se omite ese
  hallazgo (por ejemplo: tokens en lugar de valores sueltos, o la forma de mostrar la carga).
- **Es una auditoría, no se corrige sola.** Los hallazgos se presentan como propuestas ordenadas
  por impacto; no se toca código hasta que se apruebe.
- Las reglas de accesibilidad (etiquetas, foco, contraste, teclado, `aria-live`) y de formularios
  son las de mayor valor acá. Se complementa con `review-screen` (revisión en el navegador).
- Para actualizar las reglas: seguir los pasos de actualización del upstream, revisar el diff y
  cambiar el commit y el hash de arriba; el cambio entra por PR.
