---
fecha: 2026-12-11
area: git
tags: [pull-request, squash, pr-apilado, macrosistemas]
---

# Un PR apilado que se mergea después que su base no llega a `macrosistemas`

**Contexto:** el PR #45 estaba apilado sobre la rama del PR #44 (`chore/ordenar-app-src`). Los dos se mergearon con squash.

**Síntoma:** el PR #45 figuraba como mergeado, pero sus cambios no estaban en `macrosistemas`.

**Causa:** el #44 entró primero a `macrosistemas` con squash. El #45 seguía apuntando a `chore/ordenar-app-src`, así que su merge cayó en esa rama, que ya no se iba a mergear de nuevo.

**Solución:** se recuperó el contenido con cherry-pick en una rama nueva desde `macrosistemas` y se abrió el PR #46.

**Cómo aplicarlo:** antes de mergear un PR, mirar su rama destino (`gh pr view <n> --json baseRefName`). Si la base es otra rama de trabajo que ya se mergeó, cambiar el destino a `macrosistemas` antes de mergear (`gh pr edit <n> --base macrosistemas`). Después de mergear, confirmar que el commit está en la base: `git log origin/macrosistemas --oneline | grep "(#<n>)"`.

**Evidencia:** PR #45 (base `chore/ordenar-app-src`), PR #46, commit `be97141`.
