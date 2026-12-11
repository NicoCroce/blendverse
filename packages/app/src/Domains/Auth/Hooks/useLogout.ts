import { useEffect } from 'react';
import { AuthService } from '../Auth.service';
import { isLogged } from '@app/Application/Helpers/isLogged';
import { createIDBPersister } from '@app/Application/Helpers/Indexdb';
import { queryClient } from '@app/Infrastructure/Services/queryClient';

const persister = createIDBPersister();

const clearStore = async () => {
  localStorage.removeItem('logged');
  queryClient.removeQueries();
  queryClient.getQueryCache().clear();
  queryClient.getMutationCache().clear();
  await persister.removeClient();
  window.location.reload();
};

export const useLogout = () => {
  const { mutate } = AuthService.logout.useMutation({
    onSuccess: async () => {
      await clearStore();
    },
  });

  useEffect(() => {
    if (isLogged()) {
      mutate();
    }
  }, [mutate]);

  return;
};
