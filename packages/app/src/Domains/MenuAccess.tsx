import { Container } from '@app/Application';
import { MenuUsers } from './Users';
import { MenuMain } from './Main';
import { MenuAuth } from './Auth';
import { MenuConfig } from './Config';
// @gen:imports (no borrar: lo usa pnpm gen)

export const styleLink =
  'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary';

export const MenuAccess = () => (
  <>
    <Container id="sections" space="small">
      <MenuMain />
      <MenuUsers />
      {/* @gen:menu (no borrar: lo usa pnpm gen) */}
    </Container>
    <Container id="footer" space="small">
      <MenuConfig />
      <MenuAuth />
    </Container>
  </>
);
