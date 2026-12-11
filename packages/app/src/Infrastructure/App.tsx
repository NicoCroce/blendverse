import { Routes } from 'react-router-dom';
import { Toaster } from '@blendverse/design/ui/sonner';

import { AllRoutes } from './Routes';

import { ChangePasswordModal } from '@app/Domains/Users/Components/ChangePassword/ChangePasswordModal';
import { useChangeTheme } from '@app/Application/Hooks/useChangeTheme';
import { usePublicPages } from '@app/Application/Hooks/usePublicPages';

export const App = () => {
  const isPublicPage = usePublicPages();
  useChangeTheme();

  return (
    <>
      <Routes>{AllRoutes}</Routes>
      {!isPublicPage && <ChangePasswordModal />}
      <Toaster richColors />
    </>
  );
};
