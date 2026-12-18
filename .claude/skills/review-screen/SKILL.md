---
name: review-screen
description: Revisión de UX/UI de una pantalla corriendo en el navegador, de 320 px a escritorio, contra el contrato de pantalla y las reglas del app, terminando en propuestas P1/P2/P3 que el dev aprueba antes de tocar nada. Triggers "revisá la pantalla", "cómo se ve en el celular", "hacé un análisis de UX", "qué mejorarías de esta pantalla", "review the screen".
---

# Revisar una pantalla

Una review que no mira la pantalla corriendo inventa. Primero se mira, después se opina, y no se toca nada
hasta que el dev aprueba.

**Criterios:** `.claude/rules/pantallas.md` y `.claude/rules/app.md`. Esta skill no los repite:
dice cómo aplicarlos. Cómo se levanta la app: `.claude/rules/proyecto.md`. Nunca contra producción.

## 1. Correr y recorrer

1. Levantar la app y abrir la ruta en el navegador.
2. **Anchos:** 320, 375, 768, 1024 y 1280. En 768 cambia la presentación. Captura en cada uno.
3. **Estados:** cargando, vacío, error y con datos. Forzarlos con DevTools (red lenta, bloquear el pedido) o
   con datos de prueba.
4. **Interacción:** tocar lo principal, abrir y cerrar overlays, recorrer con Tab, zoom al 200%.
5. **Consola:** un error es un hallazgo.

Lo que las capturas no ven (movimiento, inercia, teclado del teléfono) se valida en un dispositivo y se aclara
en el informe.

### Roturas de UI: obligatorio en cada ancho

Con la pantalla cargada y scrolleada de arriba abajo:

1. Correr [`ui-breakage.js`](ui-breakage.js) en la página (se pega entero). Detecta scroll horizontal, píldoras
   en 2+ líneas, texto cortado sin puntos suspensivos, cosas fuera de la ventana, columnas aplastadas, textos
   superpuestos, imágenes rotas y `undefined`/`NaN` en pantalla.
2. Mirar con zoom las zonas con texto largo y probar con el dato más largo que haya.
3. Si la ventana no se puede achicar, montar la ruta en un `iframe` del ancho exacto (no escalar la página:
   escalar esconde los cortes).

Cada hallazgo del script es P1, con su ancho. «No encontró nada» también se informa, con los anchos corridos.

## 2. Mirar

Recorrer el contrato de pantalla con las capturas en la mano. Lo que se rompe en un componente compartido se
reporta como del componente: se arregla ahí, no en la pantalla.

## 3. Proponer y frenar

| P   | ancho | qué | se ve en | propuesta |
| --- | ----- | --- | -------- | --------- |

1. **P1:** rompe la tarea, la comprensión, la accesibilidad o una regla del proyecto, o la UI se ve rota.
   **P2:** sobra, pesa o confunde. **P3:** está bien, no se toca (decirlo también es la review).
2. Recomendar una opción, no listar alternativas sin elegir.
3. El texto nuevo va literal, para que el dev lo apruebe.
4. Lo estructural se muestra con la captura del antes y un boceto, no en prosa.

**Freno humano:** se aplica solo lo aprobado. Después, el chequeo completo y capturas del después en los mismos
anchos y estados.
