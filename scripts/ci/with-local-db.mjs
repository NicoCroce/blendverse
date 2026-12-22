#!/usr/bin/env node
/**
 * Corre un comando SOLO si todas las bases a las que apunta son locales. Evita probar o migrar contra
 * producción por un `.env` mal apuntado. Gestionado por ai-kit: no editar en el repo.
 *
 *   node scripts/ci/with-local-db.mjs -- <comando para levantar el servicio>
 *   node scripts/ci/with-local-db.mjs -- <comando para migrar>
 *   node scripts/ci/with-local-db.mjs --check
 *
 * Se niega también si no encuentra ninguna base configurada (correrlo en la carpeta del servicio, donde
 * está su `.env`) o si el comando pide un perfil de producción.
 *
 * Un túnel SSH escucha en localhost pero llega a otra máquina: se niega si el entorno lo configura
 * (DB_SSH_HOST) o si el puerto de la base lo atiende un proceso ssh.
 *
 * También se niega si un servicio (CORE_BASE_URL, etc.) es de otra máquina, y apaga los mails y las
 * tareas programadas.
 *
 * Entorno: `.env`, pisado por `.env.pruebas` (opcional, no se commitea), pisado por las variables ya
 * definidas. Nunca muestra valores, solo el nombre de la variable que no es local.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const STORE_URL =
  /^(mysql|mariadb|postgres|postgresql|mongodb|mongodb\+srv|redis|rediss):\/\//i;
const STORE_NAME =
  /(^|_)(DATABASE|DB|MYSQL|MARIADB|POSTGRES|POSTGRESQL|PG|MONGO|MONGODB|REDIS)(_|$)/i;
/** Archivo de base (SQLite): es de esta máquina. */
const FILE_STORE =
  /^(sqlite\d?(\+\w+)?|file):|^(\.{0,2}\/|[\w./-]+\.(db|sqlite3?)$)|^:memory:$/i;
const HOST_NAME = /HOST/i;
/** `prod`, `dev:prod`, `--profile=production`… en cualquier argumento. */
const PRODUCTION_ARG = /(^|[^a-z])prod(uction|uccion)?([^a-z]|$)/i;

/** Hosts de una URL de conexión (Mongo admite varios separados por coma). */
export const hostsOf = (url) =>
  url
    .replace(/^[^:]+:\/\//, '')
    .split(/[/?]/)[0]
    .replace(/^.*@/, '')
    .split(',')
    .map((host) =>
      (host.startsWith('[')
        ? host.slice(1, host.indexOf(']'))
        : host.replace(/:\d+$/, '')
      ).toLowerCase(),
    );

const isUrl = (value) => /^[a-z][a-z0-9+.-]*:\/\//i.test(value);

/** Variables que apuntan a una base: por el esquema de la URL o por el nombre. */
const storeEntries = (env) =>
  Object.entries(env).filter(
    ([name, value]) =>
      value &&
      (STORE_URL.test(value) ||
        (STORE_NAME.test(name) &&
          (isUrl(value) || FILE_STORE.test(value) || HOST_NAME.test(name)))),
  );

/** Las que no apuntan a esta máquina. `mongodb+srv` siempre resuelve afuera. */
export const remoteStores = (env) =>
  storeEntries(env)
    .filter(([, value]) => {
      if (FILE_STORE.test(value)) return false;
      const hosts = isUrl(value)
        ? hostsOf(value)
        : [value.trim().toLowerCase().replace(/:\d+$/, '')];
      return (
        /^mongodb\+srv/i.test(value) ||
        hosts.some((host) => !LOCAL_HOSTS.has(host))
      );
    })
    .map(([name]) => name);

/** Cambiar de carpeta haría que el comando lea otro `.env`, que acá no se revisó. */
const OTHER_DIR_ARG = /^(-C|--dir|--prefix|--cwd|--filter|-F)(=|$)/;

/** Por qué no se puede correr, o `null`. */
export const blockReason = (env, command = []) => {
  const remote = remoteStores(env);
  if (remote.length > 0)
    return `${remote.join(', ')} no apunta a una base local.`;
  if (env.DB_SSH_HOST) return 'DB_SSH_HOST abre un túnel a otra máquina.';
  if (storeEntries(env).length === 0)
    return 'no hay ninguna base configurada en esta carpeta.';
  if (command.some((arg) => PRODUCTION_ARG.test(arg)))
    return 'el comando pide un perfil de producción.';
  if (command.some((arg) => OTHER_DIR_ARG.test(arg)))
    return 'el comando cambia de carpeta: correrlo en la del servicio.';
  return null;
};

/** ¿El puerto lo atiende un túnel SSH? `lsofOutput` es la salida de `lsof -Fc`. */
export const isTunnel = (lsofOutput) =>
  /^c(ssh|autossh|sshd)$/m.test(lsofOutput);

const tunnelOn = (port) => {
  const { error, stdout } = spawnSync(
    'lsof',
    ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-Fc'],
    { encoding: 'utf8' },
  );
  if (error)
    console.error(
      'AVISO: sin lsof no se puede comprobar si el puerto es un túnel SSH.',
    );
  return isTunnel(stdout ?? '');
};

/** Solo muestran o permiten un origen: no reciben datos. */
const HARMLESS_URL = /^(URL_CLIENT|URL_IMG|URL_ECOMMERCE|VITE_\w+)$/;

/** Servicios de afuera que el server puede llamar. La tienda, por ejemplo, crea pedidos en CORE_BASE_URL. */
export const remoteServices = (fileEnv) =>
  Object.entries(fileEnv)
    .filter(
      ([name, value]) =>
        /^https?:\/\//i.test(value) &&
        !HARMLESS_URL.test(name) &&
        hostsOf(value).some((host) => !LOCAL_HOSTS.has(host)),
    )
    .map(([name]) => name);

/**
 * SMTP que no entrega nada (puerto 9, descarte). Con las variables vacías, algunos productos no
 * arrancan.
 */
const NO_MAIL = {
  EMAIL_SMTPSERVER: '127.0.0.1',
  EMAIL_SMTPPORT: '9',
  EMAIL_SMTPUSER: 'sin-correo',
  EMAIL_SMTPPASSWORD: 'sin-correo',
};

/** Sin mails ni tareas programadas, diga lo que diga el `.env`. */
export const silenced = (env) => ({
  ...env,
  ...Object.fromEntries(
    Object.keys(env)
      .filter((name) => name.startsWith('EMAIL_'))
      .map((name) => [name, '']),
  ),
  ...NO_MAIL,
  SCHEDULER_ENABLED: 'false',
});

const readEnv = (file) =>
  existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};

const main = () => {
  const fileEnv = { ...readEnv('.env'), ...readEnv('.env.pruebas') };
  const env = { ...fileEnv, ...process.env };
  // Del .env, todas las URL; de la terminal, solo las que usan los productos.
  const names = Object.keys(env).filter(
    (name) => name in fileEnv || /^(CORE|PORTAL)_BASE_URL$|^SINCRO_/.test(name),
  );
  const services = remoteServices(
    Object.fromEntries(names.map((name) => [name, env[name]])),
  );
  const separator = process.argv.indexOf('--');
  const [command, ...args] =
    separator === -1 ? [] : process.argv.slice(separator + 1);
  const port = env.DB_PORT || '3306';
  const reason =
    blockReason(env, command ? [command, ...args] : []) ??
    (tunnelOn(port)
      ? `el puerto ${port} es un túnel SSH a otra máquina.`
      : null) ??
    (services.length
      ? `${services.join(', ')} apunta a un servicio de otra máquina.`
      : null);
  if (reason) {
    console.error(
      `BLOQUEADO: ${reason} No se corre nada.\n` +
        'En `packages/server/.env.pruebas` (no se commitea): la base local, DB_SSH_HOST vacío y las URL de ' +
        'servicios en localhost.',
    );
    process.exitCode = 1;
    return;
  }
  if (!command) {
    console.log('Las bases y los servicios configurados son locales.');
    return;
  }
  const child = spawn(command, args, {
    stdio: 'inherit',
    // Marca para los scripts del repo que arman su propio entorno: no pueden elegir producción.
    env: { ...silenced(env), SOLO_BASES_LOCALES: '1' },
  });
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, () => child.kill(signal));
  child.on('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
  child.on('exit', (code) => {
    process.exitCode = code ?? 1;
  });
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
)
  main();
