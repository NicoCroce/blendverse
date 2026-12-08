import { UsersList, SearchUser, NewUserButton } from '../Components';
import { Page } from '@blendverse/design';

export const UsersListPageInfinite = () => {
  return (
    <Page
      title="Página de Usuarios Scroll Infinito"
      headerRight={<NewUserButton />}
    >
      <div className="flex flex-col items-start gap-2">
        <SearchUser />
        <UsersList />
      </div>
    </Page>
  );
};
