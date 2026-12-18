---
paths:
  - 'packages/app/src/**/*.page.tsx'
  - 'packages/app/src/**/Components/**'
---

# Contrato de pantalla

Qué se cumple en cualquier pantalla, haya diseño o no. Completa a `.claude/rules/app.md`, que define las piezas, los cuatro estados y el responsive. Si se contradicen, manda `app.md`.

## Jerarquía antes que código

Toda pantalla tiene un objetivo que se dice en una frase. Si no se puede, se pregunta antes de escribir.

| Nivel      | Pregunta                                             | En mobile (320 px)                      |
| ---------- | ---------------------------------------------------- | --------------------------------------- |
| Primario   | ¿Qué dato o acción justifica que exista la pantalla? | Nunca se colapsa ni queda tras un botón |
| Secundario | ¿Qué necesito para entender eso?                     | Puede reducirse a una línea             |
| Terciario  | ¿Qué se consulta a veces y no debe competir?         | Se colapsa o va a otra pantalla         |

## Posición y peso

1. Orden de zonas: contexto, acción, detalle.
2. Cada dato aparece una sola vez como protagonista.
3. `0` significa «todavía no hay» y `—` significa «no aplica». No se intercambian.
4. Un flujo que termina muestra que salió bien y cuál es el siguiente paso.

## Acciones

| Rol                | Regla                                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| Primaria           | Una por zona, con `Button`                                                                               |
| Alternativa        | Menos peso: `variant="outline"` o `appearance="cancel"`                                                  |
| Ícono sin texto    | `aria-label` obligatorio                                                                                 |
| Destructiva        | Se confirma **una vez** con `AlertDialogCancelConfirm` y dice qué se va a borrar. Nunca es la más fuerte |
| Filtros y búsqueda | Siempre en el mismo lugar, arriba del listado                                                            |

## Accesibilidad

1. Áreas tocables de 44 px o más en mobile.
2. Campos con etiqueta visible (el placeholder no es etiqueta) y el error junto al campo.
3. Foco visible; al cerrar un diálogo vuelve a donde estaba.
4. El color nunca es lo único que indica un estado.
5. Sin scroll horizontal de página desde 320 px, ni textos cortados al 200 % de zoom.
