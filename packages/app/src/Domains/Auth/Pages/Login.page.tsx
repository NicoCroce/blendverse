import { AuthPageLayout, LeftContentPage, LoginForm } from '../Components';
import { Spinner } from '@app/Application';
import { useLoginGate } from '../Hooks/useLoginGate';

const bg = '/images/login.png';

export const LoginPage = () => {
  const { isChecking } = useLoginGate();

  return (
    <AuthPageLayout
      title="Iniciar sesión"
      left={<LeftContentPage title="MacroGest" subtitle="Macrosistemas" />}
      background={bg}
    >
      {isChecking ? <Spinner /> : <LoginForm />}
    </AuthPageLayout>
  );
};
