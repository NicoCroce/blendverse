import { MenuItem, useDevice } from '@app/Application';
import { LogoutButton } from './Components/LogoutButton';
import { USERS_CHANGE_PASSWORD } from '../Users';
import { faUser } from '@fortawesome/free-solid-svg-icons';

export const MenuAuth = () => {
  const { isMobile } = useDevice();
  return (
    <>
      {isMobile && (
        <MenuItem to={USERS_CHANGE_PASSWORD} icon={faUser} text="Mi Cuenta" />
      )}
      <LogoutButton />
    </>
  );
};
