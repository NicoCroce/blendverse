import { createIDBPersister } from './Indexdb';

export const PERSISTER_KEY = 'reactQuery';

export const persistOptions = {
  persister: createIDBPersister(PERSISTER_KEY),
  maxAge: 1000 * 60 * 60 * 24, // 24 horas, no debe superar el gcTime del queryClient
  // descarta los datos persistidos de deploys anteriores
  buster: __APP_VERSION__,
};
