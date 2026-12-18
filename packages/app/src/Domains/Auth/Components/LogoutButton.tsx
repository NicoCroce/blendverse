import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { Container, styleLink } from '@app/Application';
import { useLogout } from '../Hooks/useLogout';

/** «Salir» del menú. Es una acción y no un enlace: se ve igual que un MenuItem. */
export const LogoutButton = () => {
  const { logout, isPending } = useLogout();

  return (
    <Container space="small">
      <button
        type="button"
        onClick={logout}
        disabled={isPending}
        className={`${styleLink} cursor-pointer disabled:opacity-50`}
      >
        <FontAwesomeIcon icon={faArrowRightFromBracket} />
        Salir
      </button>
    </Container>
  );
};
