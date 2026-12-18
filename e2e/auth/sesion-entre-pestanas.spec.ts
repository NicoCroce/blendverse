import { expect, test } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';

const USERS = {
  ana: { id: 1, mail: 'ana@example.com', name: 'Ana' },
  beto: { id: 2, mail: 'beto@example.com', name: 'Beto' },
} as const;
type TUserKey = keyof typeof USERS;

/** Server simulado: una sola sesión para todo el navegador, como la cookie. */
interface FakeServer {
  session: TUserKey | null;
  isOnline: boolean;
  logouts: number;
}

const json = (status: number, body: unknown) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(body),
});
const ok = (data: unknown) => json(200, { result: { data } });
const unauthorized = json(401, {
  error: {
    message: 'Token not provided',
    code: -32001,
    data: { code: 'UNAUTHORIZED', httpStatus: 401 },
  },
});

const startServer = async (context: BrowserContext): Promise<FakeServer> => {
  const server: FakeServer = { session: null, isOnline: true, logouts: 0 };

  await context.route('**/api/**', async (route) => {
    const url = route.request().url();
    if (!server.isOnline) return route.abort();

    if (url.includes('auth.login')) {
      const { mail } = route.request().postDataJSON() as { mail: string };
      server.session = mail === USERS.ana.mail ? 'ana' : 'beto';
      return route.fulfill(
        ok({
          ...USERS[server.session],
          ownerId: 10,
          rol: 'Full Admin',
          theme: 1,
        }),
      );
    }
    if (url.includes('auth.logout')) {
      server.logouts += 1;
      server.session = null;
      return route.fulfill(ok({ message: 'ok' }));
    }
    if (!server.session) return route.fulfill(unauthorized);
    if (url.includes('getPermissionByUser')) return route.fulfill(ok([]));
    return route.fulfill(ok(null));
  });

  return server;
};

const login = async (page: Page, user: TUserKey) => {
  await page.getByLabel('Email').fill(USERS[user].mail);
  await page.getByLabel('Constraseña').fill('12345678');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expectMain(page, user);
};
const expectMain = async (page: Page, user: TUserKey) => {
  await expect(page).toHaveURL(/#\/main$/);
  await expect(page.getByText(`Bienvenido, ${USERS[user].name}`)).toBeVisible();
};
const expectLogin = async (page: Page) => {
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('button', { name: 'Ingresar' })).toBeVisible();
};
/** Espera hasta que la prueba decida que el server puede responder. */
const holdRequest = async (context: BrowserContext, procedure: string) => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  let arrived = () => {};
  const received = new Promise<void>((resolve) => (arrived = resolve));
  await context.route(`**/api/${procedure}**`, async (route) => {
    arrived();
    await gate;
    await route.fallback();
  });
  return { received, release };
};
const open = async (context: BrowserContext, route = '/#/') => {
  const page = await context.newPage();
  await page.goto(route);
  return page;
};
/** Todo lo que el navegador dejó guardado. */
const readStorage = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const local = JSON.stringify({ ...localStorage });
        const request = indexedDB.open('keyval-store');
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('keyval')) return resolve(local);
          const all = db.transaction('keyval').objectStore('keyval').getAll();
          all.onsuccess = () => resolve(local + JSON.stringify(all.result));
        };
      }),
  );

test('F1-CU1, F1-CU2: salir en una pestaña cierra todas y avisa en las demás', async ({
  context,
}) => {
  await startServer(context);
  const first = await open(context);
  await login(first, 'ana');
  const second = await open(context, '/#/main');
  const third = await open(context, '/#/users');
  await expectMain(second, 'ana');

  await first.getByRole('button', { name: 'Salir' }).click();

  // RN1: en menos de 1 segundo.
  await Promise.all(
    [second, third].map((page) =>
      expect(page).toHaveURL(/#\/$/, { timeout: 1000 }),
    ),
  );
  await Promise.all([first, second, third].map(expectLogin));
  const notice = 'Se cerró la sesión en otra pestaña';
  await expect(second.getByText(notice)).toBeVisible();
  await expect(third.getByText(notice)).toBeVisible();
  await expect(first.getByText(notice)).toHaveCount(0);
  expect(await readStorage(first)).not.toContain('Ana');
});

test('F1-CU3: sin conexión avisa y no cierra ninguna', async ({ context }) => {
  const server = await startServer(context);
  const first = await open(context);
  await login(first, 'ana');
  const second = await open(context, '/#/main');
  await expectMain(second, 'ana');

  server.isOnline = false;
  await first.getByRole('button', { name: 'Salir' }).click();

  await expect(
    first.getByText('No se pudo cerrar la sesión. Revisá la conexión.'),
  ).toBeVisible();
  await expectMain(first, 'ana');
  await expectMain(second, 'ana');
});

test('F2-CU1: si entra otro usuario, las demás pestañas pasan a ese usuario', async ({
  context,
}) => {
  await startServer(context);
  const waiting = await open(context);
  await expectLogin(waiting);
  const ana = await open(context);
  await login(ana, 'ana');

  await login(waiting, 'beto');

  await expectMain(ana, 'beto');
  await expect(ana.getByText('Ana')).toHaveCount(0);
  expect(await readStorage(ana)).not.toContain('Ana');
});

test('F2-CU1, RN3: si vuelve a entrar el mismo, la otra pestaña no se recarga', async ({
  context,
}) => {
  await startServer(context);
  const waiting = await open(context);
  await expectLogin(waiting);
  const ana = await open(context);
  await login(ana, 'ana');
  await ana.goto('/#/account/change-password');
  const field = ana.locator('input').first();
  await field.fill('a medio escribir');

  await login(waiting, 'ana');

  await expect(field).toHaveValue('a medio escribir');
});

test('F2-CU2: una pestaña que se perdió el aviso se pone al día al volver', async ({
  context,
}) => {
  await startServer(context);
  const asleep = await open(context);
  await login(asleep, 'ana');
  // Cambiar la marca en la misma pestaña no dispara el evento `storage`.
  await asleep.evaluate(() => localStorage.removeItem('logged'));
  await expectMain(asleep, 'ana');

  await asleep.evaluate(() => window.dispatchEvent(new Event('focus')));

  await expectLogin(asleep);
});

test('F2-CU2: una pestaña que el navegador descartó vuelve al login con el aviso', async ({
  context,
}) => {
  await startServer(context);
  const first = await open(context);
  await login(first, 'ana');
  const discarded = await open(context, '/#/main');
  await expectMain(discarded, 'ana');
  await discarded.goto('about:blank');
  await first.getByRole('button', { name: 'Salir' }).click();
  await expectLogin(first);

  await discarded.goto('/#/main');

  await expectLogin(discarded);
  await expect(
    discarded.getByText('Se cerró la sesión en otra pestaña'),
  ).toBeVisible();
});

test('RN9: una pestaña atrasada no vuelve a guardar los datos anteriores', async ({
  context,
}) => {
  await startServer(context);
  const late = await open(context);
  await login(late, 'ana');
  await expect.poll(() => readStorage(late)).toContain('Ana');
  // Otra sesión, sin que la pestaña se entere.
  await late.evaluate(async () => {
    localStorage.setItem('logged', JSON.stringify({ id: 'otra', userId: 2 }));
    await new Promise((resolve) => {
      const request = indexedDB.open('keyval-store');
      request.onsuccess = () => {
        const tx = request.result.transaction('keyval', 'readwrite');
        tx.objectStore('keyval').clear();
        tx.oncomplete = resolve;
      };
    });
  });

  const request = late.waitForResponse('**/api/users.getAll**');
  await late.evaluate(() => (window.location.hash = '#/users?name=x'));
  await request;

  expect(await readStorage(late)).not.toContain('Ana');
});

test('F3-CU1: con otra pestaña en uso, la nueva entra directo', async ({
  context,
}) => {
  const server = await startServer(context);
  const first = await open(context);
  await login(first, 'ana');

  const second = await open(context);

  await expectMain(second, 'ana');
  await expectMain(first, 'ana');
  expect(server.logouts).toBe(0);
});

test('F3-CU2: sin otra pestaña, abrir el login cierra la sesión anterior', async ({
  context,
}) => {
  const server = await startServer(context);
  const first = await open(context);
  await login(first, 'ana');
  await first.close();

  const second = await open(context);

  await expectLogin(second);
  expect(server.logouts).toBe(1);
  expect(await readStorage(second)).not.toContain('Ana');
});

test('F3-CU3: con la sesión vencida no entra y cierra las demás', async ({
  context,
}) => {
  const server = await startServer(context);
  const first = await open(context);
  await login(first, 'ana');
  server.session = null;

  const second = await open(context);

  await expectLogin(second);
  await expectLogin(first);
  expect(await readStorage(second)).not.toContain('Ana');
});

test('F3-CU1: si se sale mientras la nueva está entrando, queda en el login', async ({
  context,
}) => {
  await startServer(context);
  const first = await open(context);
  await login(first, 'ana');
  const check = await holdRequest(context, 'permissions.getPermissionByUser');
  const entering = await open(context);
  await check.received;

  await first.getByRole('button', { name: 'Salir' }).click();
  await expectLogin(first);
  check.release();

  await expectLogin(entering);
});

test('abrir una pantalla interna sin sesión lleva al login, sin aviso', async ({
  context,
}) => {
  await startServer(context);

  const page = await open(context, '/#/main');

  await expectLogin(page);
  await expect(
    page.getByText('Se cerró la sesión en otra pestaña'),
  ).toHaveCount(0);
});
