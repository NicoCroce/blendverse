import { AppShell } from '@blendverse/web';
import { App } from '@app/Infrastructure/App';
import { usePublicPages } from '@app/Application/Hooks';
import { NavBar } from '../NavBar/NavBar';
import { Header } from '../Header';

export const Layout = () => {
  const isPublicPage = usePublicPages();

  if (isPublicPage) {
    return (
      <main className="h-full">
        <App />
      </main>
    );
  }

  return (
    <AppShell header={<Header />} sidebar={<NavBar />}>
      <App />
    </AppShell>
  );
};
