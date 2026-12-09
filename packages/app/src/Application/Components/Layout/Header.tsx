import { faArrowLeft, faLock } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useNavigate } from 'react-router-dom';
import {
  AccountMenu,
  AppHeader,
  Container,
  MobileMenu,
  Title,
  useDevice,
} from '@blendverse/design';
import { Button } from '@blendverse/design/ui/button';
import { useGlobalStore } from '@app/Application/Hooks';
import img from '@app/Application/Images/icon-192x192.png';
import { USERS_CHANGE_PASSWORD } from '@app/Domains/Users';
import { NavBar } from './NavBar/NavBar';

const ACCOUNT_MENU_ITEMS = [
  { label: 'Cambiar contraseña', to: USERS_CHANGE_PASSWORD, icon: faLock },
];

export const Header = () => {
  const navigate = useNavigate();
  const { isDesktop, isMobile } = useDevice();
  const { data: backButtonIsVisible } =
    useGlobalStore<boolean>('backButtonEnabled');

  return (
    <AppHeader
      start={
        backButtonIsVisible && (
          <Button onClick={() => navigate(-1)} variant="outline">
            <FontAwesomeIcon icon={faArrowLeft} size="1x" />
          </Button>
        )
      }
      center={
        <Container row align="center" justify="center" space="small">
          <img src={img} width={36} className="p-1 grayscale-[50%]" />
          <Title variant="h3" className="text-primary">
            MacroGest
          </Title>
        </Container>
      }
      end={
        <>
          {isDesktop && <AccountMenu items={ACCOUNT_MENU_ITEMS} />}
          {isMobile && (
            <MobileMenu>
              <NavBar />
            </MobileMenu>
          )}
        </>
      }
    />
  );
};
