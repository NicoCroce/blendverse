import { registerDomains } from '@server/domains/register';
import { container } from '@server/Infrastructure/di/Container';
import { asClass, asValue } from 'awilix';
import { MailNotificationService } from '@server/Infrastructure/utils/Email';
import { Express } from 'express';

export const registerDI = (app: Express) =>
  container.register({
    app: asValue(app),
    // Servicios de infraestructura compartidos entre dominios.
    mailNotificationService: asClass(MailNotificationService),
    ...registerDomains(),
  });
