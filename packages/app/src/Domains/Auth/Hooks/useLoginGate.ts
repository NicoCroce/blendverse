import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { TRPCClientError } from '@trpc/client';
import { useNavigate } from 'react-router-dom';
import { isLogged, readSession } from '@app/Application/Helpers/session';
import { isUsedByOtherTab } from '@app/Application/Helpers/sessionTabs';
import { MAIN_ROUTE } from '@app/Domains/Main';
import {
  closeSession,
  closeSessionAndReload,
  wasClosedElsewhere,
} from '@app/Infrastructure/Services/session';
import { requestLogout, requestSessionCheck } from '../Auth.service';

type TSessionStatus = 'valid' | 'expired' | 'unknown';

const getSessionStatus = async (): Promise<TSessionStatus> => {
  try {
    await requestSessionCheck();
    return 'valid';
  } catch (error) {
    const status =
      error instanceof TRPCClientError ? error.data?.httpStatus : undefined;
    if (status === undefined || status >= 500) return 'unknown';
    // Un 403 o un 404 no dicen nada en contra de la sesión.
    return status === 401 ? 'expired' : 'valid';
  }
};

/**
 * Qué hacer al abrir el login con una sesión vigente:
 * - si otra pestaña la está usando, entra directo;
 * - si no, la cierra: en una computadora compartida nadie entra con la cuenta
 *   de quien se fue sin salir;
 * - si venció, limpia los datos guardados.
 */
export const useLoginGate = () => {
  const navigate = useNavigate();
  const [isChecking, setIsChecking] = useState(isLogged);
  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    if (wasClosedElsewhere()) {
      // El Toaster se monta después que esta página.
      setTimeout(() => toast.info('Se cerró la sesión en otra pestaña'));
    }

    const session = readSession();
    if (!session) return;

    /** Mientras se esperaba, otra pestaña pudo salir o entrar con otro usuario. */
    const isSameSession = () => readSession()?.id === session.id;

    const resolveSession = async () => {
      const isInUse = await isUsedByOtherTab(session.id);
      if (isInUse) {
        const status = await getSessionStatus();
        if (status === 'valid' && isSameSession())
          return navigate(MAIN_ROUTE, { replace: true });
        if (status === 'expired' && isSameSession()) await closeSession();
      } else if (isSameSession()) {
        await requestLogout();
        if (isSameSession()) return closeSessionAndReload();
      }
      setIsChecking(false);
    };

    resolveSession().catch(() => setIsChecking(false));
  }, [navigate]);

  return { isChecking };
};
