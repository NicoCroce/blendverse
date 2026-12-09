import { UserCard } from '@blendverse/design';
import { MenuAccess } from '@app/Domains/MenuAccess';
import { TUserLogged } from '@app/Domains/Users';
import { useGlobalStore } from '@app/Application/Hooks';

/** Contenido del menú: va en el lateral de AppShell y en el MobileMenu. */
export const NavBar = () => {
  const { data: dataUser } = useGlobalStore<TUserLogged>('dataUser');

  return (
    <div className="flex h-full flex-col pt-6 md:pt-14">
      <UserCard
        name={dataUser?.name}
        imageUrl={dataUser?.userImage}
        companyName={dataUser?.companyName}
        companyLogo={dataUser?.companyLogo}
      />
      <nav className="mt-4 flex h-full flex-col justify-between md:px-2 md:py-4">
        <MenuAccess />
      </nav>
    </div>
  );
};
