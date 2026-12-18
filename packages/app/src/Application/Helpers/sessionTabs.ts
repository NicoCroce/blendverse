/**
 * Qué pestañas están usando una sesión.
 *
 * Cada una mantiene un Web Lock compartido mientras muestra una pantalla
 * privada. El navegador lo suelta solo cuando la pestaña se cierra y no hace
 * falta que responda, así que funciona aunque esté suspendida. Si el navegador la
 * descartó para ahorrar memoria, en cambio, cuenta como cerrada.
 *
 * Sin Web Locks (navegador viejo o página sin HTTPS) se asume que no hay otra.
 */
const lockName = (sessionId: string) => `session:${sessionId}`;

let held: {
  sessionId: string;
  release: () => void;
  done: Promise<void>;
} | null = null;

export const releaseTab = async (): Promise<void> => {
  if (!held) return;
  const { release, done } = held;
  held = null;
  release();
  await done;
};

export const holdTab = (sessionId: string): void => {
  if (held?.sessionId === sessionId || !navigator.locks) return;
  void releaseTab();

  let release = () => {};
  const untilRelease = new Promise<void>((resolve) => {
    release = resolve;
  });
  const done = navigator.locks
    .request(lockName(sessionId), { mode: 'shared' }, () => untilRelease)
    .catch(() => undefined);
  held = { sessionId, release, done };
};

/** ¿Otra pestaña está usando la sesión? Esta no cuenta: deja de usarla primero. */
export const isUsedByOtherTab = async (sessionId: string): Promise<boolean> => {
  if (!navigator.locks) return false;
  await releaseTab();
  const { held: locks = [] } = await navigator.locks.query();
  return locks.some(({ name }) => name === lockName(sessionId));
};
