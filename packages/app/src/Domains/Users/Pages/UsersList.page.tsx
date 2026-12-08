import { UsersList, SearchUser, NewUserButton } from '../Components';
import { Page } from '@blendverse/design';

export const UsersListPage = () => {
  return (
    <Page title="Usuarios" headerRight={<NewUserButton />}>
      <div className="flex flex-col items-start gap-2">
        <SearchUser />
        <UsersList />
      </div>
    </Page>
  );
};
