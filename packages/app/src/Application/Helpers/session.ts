import { uuid } from './uuid';

/**
 * Sesión del navegador, compartida por todas las pestañas.
 *
 * La cookie es una sola para todas, pero cada pestaña guarda sus propios datos
 * en memoria. La marca de `localStorage` dice qué sesión está vigente y cada
 * pestaña recuerda de qué sesión son los datos que tiene: si no coinciden, esos
 * datos son de otra sesión y no se muestran ni se guardan.
 *
 * La marca no autoriza nada (eso lo decide el server) y no lleva datos
 * personales ni el token: cualquier script de la página la puede leer.
 */
export const SESSION_KEY = 'logged';

export interface SessionMark {
  /** Cambia cuando entra otro usuario. Si vuelve a entrar el mismo, se mantiene. */
  id: string;
  userId: number | null;
}

/** Marca de versiones anteriores: hay sesión, pero no se sabe de quién. */
const LEGACY_MARK: SessionMark = { id: 'legacy', userId: null };

export const readSession = (): SessionMark | null => {
  const value = localStorage.getItem(SESSION_KEY);
  if (!value) return null;
  if (value === 'true') return LEGACY_MARK;
  try {
    const { id, userId } = JSON.parse(value);
    return typeof id === 'string' ? { id, userId: userId ?? null } : null;
  } catch {
    return null;
  }
};

export const isLogged = () => readSession() !== null;

/** Marca para el usuario que entra: la vigente si ya era suya, o una nueva. */
export const nextSession = (userId: number | null): SessionMark => {
  const current = readSession();
  const isSameUser = userId !== null && current?.userId === userId;
  return isSameUser ? current : { id: uuid(), userId };
};

/** Escribir o borrar la marca es lo que avisa a las demás pestañas (evento `storage`). */
export const writeSession = (mark: SessionMark) =>
  localStorage.setItem(SESSION_KEY, JSON.stringify(mark));
export const removeSession = () => localStorage.removeItem(SESSION_KEY);

// ─── De qué sesión son los datos de esta pestaña ────────────────────────────

let dataSessionId: string | null = readSession()?.id ?? null;

export const getDataSession = () => dataSessionId;
export const setDataSession = (id: string | null) => {
  dataSessionId = id;
};

/** ¿Los datos de esta pestaña (o los de `sessionId`) son de la sesión vigente? */
export const isDataCurrent = (sessionId = dataSessionId) =>
  sessionId === (readSession()?.id ?? null);
