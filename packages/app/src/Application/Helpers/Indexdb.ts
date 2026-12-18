import type { PersistedClient } from '@tanstack/react-query-persist-client';
import { del, get, set, update } from 'idb-keyval';
import { getDataSession, isDataCurrent } from './session';

/** Los datos guardados llevan la sesión a la que pertenecen. */
interface StoredClient {
  sessionId: string | null;
  client: PersistedClient;
}

export function createIDBPersister(idbValidKey = 'reactQuery') {
  const writeClient = (sessionId: string | null, client: PersistedClient) =>
    set(idbValidKey, { sessionId, client } satisfies StoredClient);

  return {
    /** Guarda sin comprobar la sesión: solo para dejar lista una que recién empieza. */
    writeClient,
    persistClient: async (client: PersistedClient) => {
      const sessionId = getDataSession();
      // Se comprueba dentro de la transacción: una pestaña atrasada no puede
      // volver a escribir lo que otra ya borró.
      await update<StoredClient>(idbValidKey, (stored) =>
        isDataCurrent(sessionId) ? { sessionId, client } : stored!,
      );
    },
    restoreClient: async () => {
      const stored = await get<StoredClient>(idbValidKey);
      if (stored?.sessionId !== getDataSession()) return undefined;
      return stored?.client;
    },
    removeClient: async () => {
      await del(idbValidKey);
    },
  };
}
