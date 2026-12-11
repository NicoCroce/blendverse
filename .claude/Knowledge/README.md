# Knowledge — log de aprendizajes

Acá se registra lo que Claude aprende trabajando en el repo: causas de errores, comportamientos no obvios de una herramienta y decisiones con su porqué. Sirve para no volver a investigar lo mismo.

El log es la carpeta: un archivo por aprendizaje, con la fecha adelante. `ls -r .claude/Knowledge` los muestra del más nuevo al más viejo. Un archivo por aprendizaje evita conflictos cuando cada producto mergea la rama base.

## Cuándo registrar

Apenas se confirma el hallazgo, no al final de la sesión:

- Se resolvió un error cuya causa no era evidente.
- Una herramienta, librería o comando se comportó distinto a lo esperado.
- Se tomó una decisión que alguien podría querer revertir sin conocer el motivo.
- El usuario corrigió un enfoque.
- Se encontró un patrón del repo que las reglas no documentan.

No se registra:

- El resumen de la tarea ni lo que ya cuentan el commit o el PR.
- Lo que ya está en `CLAUDE.md`, `.claude/rules/` o una skill.
- Hipótesis sin comprobar.
- Credenciales, tokens, datos de clientes ni datos personales.

En la rama `macrosistemas` solo van aprendizajes genéricos. Lo que es propio de un producto se registra en el repo de ese producto, en esta misma carpeta.

## Formato

Nombre del archivo: `AAAA-MM-DD-tema-en-kebab-case.md`. La fecha es la del día en que se aprendió, tomada del sistema (`date +%F`).

```markdown
---
fecha: AAAA-MM-DD
area: app | server | tooling | git | infra | ia
tags: [palabra, palabra]
---

# Título: el hallazgo en una oración

**Contexto:** qué se estaba haciendo.

**Síntoma:** el error textual o el comportamiento observado.

**Causa:** por qué pasaba.

**Solución:** qué se hizo.

**Cómo aplicarlo:** en qué situación vuelve a servir y qué hacer.

**Evidencia:** commit, PR o `archivo:línea`.
```

Los tags son las palabras por las que alguien lo buscaría: el nombre de la herramienta, el código de error, el dominio.

## Cómo se usa

- Antes de empezar una tarea o de investigar un error: `ls -r .claude/Knowledge` y `grep -ril "<tema o error>" .claude/Knowledge`. Si hay una entrada sobre el tema, leerla primero.
- Si una entrada resultó equivocada o quedó vieja, corregirla o borrarla. No agregar otra que la contradiga.
- Si un aprendizaje se repite o pasa a ser una norma, moverlo a `.claude/rules/`, a una skill o a `CLAUDE.md`, y agregar a la entrada la línea `promovido_a: <ruta>` en el encabezado.
