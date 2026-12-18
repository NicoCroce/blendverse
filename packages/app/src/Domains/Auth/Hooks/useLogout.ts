import { toast } from 'sonner';
import { closeSessionAndReload } from '@app/Infrastructure/Services/session';
import { AuthService } from '../Auth.service';

/** Cierra la sesión en todas las pestañas. Si el server no confirma, no cierra ninguna. */
export const useLogout = () => {
  const { mutate, isPending } = AuthService.logout.useMutation({
    onSuccess: closeSessionAndReload,
    onError: () => {
      toast.error('No se pudo cerrar la sesión. Revisá la conexión.');
    },
  });

  return { logout: () => mutate(), isPending };
};
