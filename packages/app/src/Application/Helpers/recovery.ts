import { del } from 'idb-keyval';
import { PERSISTER_KEY } from './persister';

const RECOVERY_FLAG = 'app-recovery-attempted';

/**
 * Limpia todo lo que pueda contener una versión anterior de la app
 * (queries persistidas, service workers y sus cachés).
 */
export const clearAppCache = async (): Promise<void> => {
  await del(PERSISTER_KEY).catch(() => undefined);

  if ('serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((r) => r.unregister()));
  }

  if ('caches' in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }
};

export const hasAttemptedRecovery = (): boolean =>
  sessionStorage.getItem(RECOVERY_FLAG) === 'true';

/**
 * Limpia las cachés y recarga una sola vez por sesión del navegador.
 * Devuelve false si ya se intentó recuperar, para evitar bucles de recarga.
 */
export const recoverApp = async (force = false): Promise<boolean> => {
  if (!force && hasAttemptedRecovery()) return false;

  sessionStorage.setItem(RECOVERY_FLAG, 'true');
  await clearAppCache();
  window.location.reload();
  return true;
};
