---
name: blendverse-email
description: Envío de mails y tareas programadas en Blendverse (MailNotificationService, templates, caso de uso inyectable, Scheduler). Usar cuando una funcionalidad manda un mail o corre en un horario.
---

# Mails y tareas programadas

## Piezas existentes (no recrear)

- `src/Infrastructure/utils/Email/MailNotification.service.ts`: `MailNotificationService.send({ to, template, cc?, bcc?, attachments?, from? })` y `sendBatch(items)` (no se corta ante un fallo, devuelve `{ results, errors }`). Registrado en el contenedor como `mailNotificationService`.
- `src/Infrastructure/utils/Email/Templates/`: un archivo `[caso].template.ts` por mail, que devuelve `{ subject, html }` (`EmailTemplateResult`). Se exportan agrupados en `emailTemplates` desde `Templates/index.ts`. `generic.template.ts` y `shared.ts` tienen el layout común.
- `src/Infrastructure/Scheduler/index.ts`: `registerScheduledJob({ name, cron, timezone?, run })` registra una tarea (antes de `startScheduledJobs()`); un error en `run` se loguea y no se propaga.
- Configuración SMTP: variables de entorno leídas en `Email/Config/smtp.config.ts`. Nunca credenciales en código.

## Mandar un mail desde una funcionalidad

1. **Template**: creá `Templates/[caso].template.ts` imitando `newUserRegistration.template.ts`, agregalo a `emailTemplates` en `Templates/index.ts` y escribí su spec en `Templates/specs/`. Todo dato que venga del usuario pasa por `escapeHtml` (de `Templates/shared.ts`) antes de entrar al HTML.
2. **Caso de uso**: `Send[Caso]Email` en el dominio que dispara el mail, que inyecta `mailNotificationService`. Nunca `new MailNotificationService()`.
3. **Desde el caso de uso de negocio**: inyectá `_send[Caso]Email` y llamalo con `executeUseCase`.

Referencia real: `domains/Users/Application/UseCases/SendNewUserEmail.usecase.ts` y su uso en `RegisterUser.usecase.ts`.

```ts
export class SendNewUserEmail implements IUseCase<void> {
  constructor(
    private readonly mailNotificationService: MailNotificationService,
  ) {}

  async execute({ input: { name, mail } }: ISendNewUserEmail): Promise<void> {
    try {
      await this.mailNotificationService.send({
        to: mail,
        template: emailTemplates.newUserRegistration({
          userName: name,
          userEmail: mail,
        }),
      });
    } catch (error) {
      logger.error(error, `Error al enviar email de bienvenida a ${mail}`);
    }
  }
}
```

**Decisión obligatoria en la evaluación funcional**: ¿si el mail falla, la operación falla? Por defecto **no**: se registra con `logger.error` y la operación sigue (como arriba). Si la regla de negocio dice que sí, el caso de uso deja propagar el error y la operación se hace después del envío o con transacción.

- Varios destinatarios con contenido distinto: `sendBatch`, nunca un `await send` dentro de un `for`.
- Los destinatarios de otro dominio (mails de usuarios) se piden con su caso de uso (`_getEmailsByUsersId`), skill `blendverse-cross-domain`.
- Nunca loguear el contenido del mail ni tokens incluidos en links.

## Tests

- Spec del caso de uso de envío: `mailNotificationService` mockeado (`{ send: vi.fn() }`); verificar destinatario y template, y que un fallo no lance (o sí, según la regla).
- Spec del caso de uso de negocio: el `_send...Email` mockeado; verificar que se llama con los datos correctos y solo en el camino que corresponde.

## Tareas programadas

Una tarea programada solo orquesta: resuelve un caso de uso del contenedor y lo ejecuta. La lógica vive en el caso de uso, con sus tests. Se registra con `registerScheduledJob`, con `run` resolviendo el caso de uso del contenedor; leé `Scheduler/index.ts` y su spec antes de agregar una. Una tarea que recorre empresas ejecuta el caso de uso con el `requestContext` de cada una; nunca consulta sin filtro de empresa.
