---
name: blendverse-seguridad
description: Qué riesgo cubre cada pieza de seguridad de Blendverse y cómo usarla. Sesión, permisos por procedure, datos de otra empresa, validación, SQL, archivos, logs y secretos. Usar al crear o cambiar un procedure, un repositorio, el login, los permisos o una subida de archivos, y al revisar la seguridad de un cambio. Para el marco general, owasp-security.
---

# Seguridad en Blendverse

Las normas están en `.claude/rules/server.md`. Acá está qué pieza cubre cada riesgo y qué **no** cubre.

| Riesgo                            | Control                                                                                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Entrar sin sesión                 | `protectedProcedure` (`Infrastructure/trpc/TrpcInstance.ts`). `procedure` a secas es público: lo usa `Auth`. Al auditar, buscar los demás (comando abajo). Uno nuevo lo aprueba el usuario |
| Hacer algo sin permiso            | Se verifica en el caso de uso con `_getPermissionsByUser`. Modelo: `Features/Application/UseCases/GetManageableCompanyFeatureId.usecase.ts`                                                |
| Ver o tocar datos de otra empresa | `TenantAwareRepository`: `requireOwnerId` para leer, `tenantCreate`, `tenantUpdate` y `tenantDelete` para escribir. Tablas hijas, filtradas por el padre                                   |
| Campos de más en el input         | Schema Zod con los campos exactos, sin `.passthrough()`. Nunca `id_propietario`, rol ni precio que el cliente no deba decidir                                                              |
| Inyección SQL                     | Consultas con Sequelize. Si hace falta `sequelize.query`, con `replacements`. Orden y columnas, desde una lista cerrada                                                                    |
| Contraseñas                       | `getCryptedPassword` y `comparePassword`. La clave nunca sale en una respuesta ni en un log                                                                                                |
| Errores que cuentan de más        | `AppError` con un mensaje para el usuario. Nunca el error de la base tal cual                                                                                                              |
| Archivos                          | `ImageUploader` y `useImageUploadHandler`. Validar tipo y tamaño en el server                                                                                                              |
| HTML inyectado                    | React escapa solo. `dangerouslySetInnerHTML` no se usa                                                                                                                                     |
| Datos guardados en el navegador   | Sin tokens ni datos personales en `localStorage`. La sesión va en una cookie `httpOnly`                                                                                                    |
| Secretos                          | Solo en `.env`. En el app, todo lo que empieza con `VITE_` es público                                                                                                                      |

Procedures públicos, sin los que exigen sesión:

```bash
grep -rnE '(^|[^a-zA-Z])procedure(\.|$)' packages/server/src/domains --include='*.controller.ts'
```

## Lo que más se olvida

1. **`protectedProcedure` solo comprueba la sesión, no el permiso.** Cualquier usuario logueado, incluido un cliente de la tienda, puede llamarlo. Si la acción es de un rol, el permiso se verifica en el caso de uso.
2. **Ocultar un botón no es un control.** `useIsEditable` y `useHasPermission` son para la pantalla; el server tiene que rechazar igual.
3. **Una empresa no se elige desde el cliente.** Si el producto administra varias (`backoffice`), es una decisión explícita y va en la propuesta.
4. **404 y no 403** cuando el registro es de otra empresa: no se confirma que existe.

## Al corregir una vulnerabilidad

Sumar el test que la reproduce. Ese test no se borra. Si el problema está en la base, se corrige en `blendverse` y se avisa qué productos lo tienen.

## Cierre

- [ ] Cada procedure nuevo o modificado: sesión, permiso y schema Zod. Si uno existente ya no verificaba el permiso, informarlo; no se cambia sin pedido.
- [ ] Cada repositorio nuevo o cambiado: spec `.tenant.spec.ts`.
- [ ] Ninguna respuesta ni log con claves, tokens o datos personales de más.
