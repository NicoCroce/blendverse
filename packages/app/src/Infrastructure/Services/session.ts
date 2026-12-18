import { dehydrate } from '@tanstack/react-query';
import { persistOptions } from '@app/Application/Helpers/persister';
import {
  getDataSession,
  isDataCurrent,
  nextSession,
  readSession,
  removeSession,
  SESSION_KEY,
  setDataSession,
  writeSession,
} from '@app/Application/Helpers/session';
import { holdTab, releaseTab } from '@app/Application/Helpers/sessionTabs';
import { queryClient } from './queryClient';

const { persister, buster } = persistOptions;
const CLOSED_ELSEWHERE_FLAG = 'session-closed-elsewhere';
/** La pestaña tuvo una sesión. Está en sessionStorage porque sobrevive a un descarte. */
const WAS_IN_USE_FLAG = 'session-was-in-use';

const routes = { login: '/', home: '/' };

/** La pestaña está en una pantalla privada y tiene que reaccionar a los cambios. */
let isPrivate = false;
/** Esta pestaña está abriendo o cerrando la sesión: no reacciona a su propio cambio. */
let isBusy = false;

/**
 * Borra los datos en memoria. Las queries que alguien está mostrando se vacían en
 * vez de quitarse: un componente queda atado a la query que leyó y, si se quita,
 * no se entera de los datos nuevos.
 */
const clearMemory = () => {
  const cache = queryClient.getQueryCache();
  for (const query of cache.getAll()) {
    if (query.getObserversCount() > 0) query.reset();
    else cache.remove(query);
  }
  queryClient.getMutationCache().clear();
  setDataSession(null);
};

/** Recarga en otra ruta. Oculta la página para que no se vea nada de la sesión anterior. */
const leaveTo = (route: string) => {
  isBusy = true;
  document.documentElement.style.visibility = 'hidden';
  window.history.replaceState(null, '', `#${route}`);
  window.location.reload();
};

/**
 * Compara los datos de la pestaña con la sesión vigente y se pone al día. Sin
 * sesión, una pantalla privada vuelve siempre al login: si el navegador descartó
 * la pestaña, al recargarse ya no tiene datos con los que comparar.
 */
export const syncSession = () => {
  if (isBusy) return;
  const hasSession = readSession() !== null;
  if (isDataCurrent() && (hasSession || !isPrivate)) return;
  if (getDataSession() !== null) clearMemory();
  if (!isPrivate) return;

  if (!hasSession && sessionStorage.getItem(WAS_IN_USE_FLAG)) {
    sessionStorage.setItem(CLOSED_ELSEWHERE_FLAG, 'true');
  }
  leaveTo(hasSession ? routes.home : routes.login);
};

/**
 * Empieza la sesión del usuario que ingresó. `seed` carga sus datos en memoria:
 * se guardan antes de avisar, para que las demás pestañas los encuentren.
 */
export const openSession = async (userId: number | null, seed: () => void) => {
  const mark = nextSession(userId);
  isBusy = true;
  if (!isDataCurrent() || readSession()?.id !== mark.id) clearMemory();
  setDataSession(mark.id);
  seed();
  await persister
    .writeClient(mark.id, {
      timestamp: Date.now(),
      buster,
      clientState: dehydrate(queryClient),
    })
    .catch(() => undefined);
  writeSession(mark);
  isBusy = false;
  // Lo que se vació y sigue en pantalla (el tema, por ejemplo) se vuelve a pedir.
  void queryClient.refetchQueries({
    type: 'active',
    predicate: ({ state }) => state.data === undefined,
  });
};

/** Borra la sesión de este navegador. No avisa al server: eso va antes. */
export const closeSession = async () => {
  removeSession();
  clearMemory();
  await persister.removeClient().catch(() => undefined);
};

/** Cierra la sesión y vuelve al login con la página limpia. */
export const closeSessionAndReload = async () => {
  isBusy = true;
  await closeSession();
  leaveTo(routes.login);
};

/** Avisa si esta pestaña está en una pantalla privada o en una pública. */
export const setPrivateScreen = (value: boolean) => {
  isPrivate = value;
  if (!value) return void releaseTab();
  syncSession();
  const session = readSession();
  if (!session || isBusy) return;
  sessionStorage.setItem(WAS_IN_USE_FLAG, 'true');
  holdTab(session.id);
};

/** ¿Se llegó al login porque la sesión se cerró en otra pestaña? Se consulta una vez. */
export const wasClosedElsewhere = () => {
  const value = sessionStorage.getItem(CLOSED_ELSEWHERE_FLAG) === 'true';
  sessionStorage.removeItem(CLOSED_ELSEWHERE_FLAG);
  sessionStorage.removeItem(WAS_IN_USE_FLAG);
  return value;
};

/** Escucha los cambios de sesión de las demás pestañas. Se llama una vez, en main.tsx. */
export const registerSessionSync = (appRoutes: typeof routes) => {
  Object.assign(routes, appRoutes);
  window.addEventListener('storage', ({ key }) => {
    // `key` es null cuando se vació todo el almacenamiento.
    if (key === SESSION_KEY || key === null) syncSession();
  });
  // Una pestaña suspendida se pudo perder el aviso.
  window.addEventListener('focus', syncSession);
  window.addEventListener('pageshow', syncSession);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncSession();
  });
  // La sesión pudo cambiar mientras cargaba la página.
  syncSession();
};
