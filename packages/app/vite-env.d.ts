/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_APP_NAME: string;
  // Añade aquí otras variables de entorno que uses en tu proyecto
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Identificador de build inyectado por Vite (ver `define` en vite.config.ts)
declare const __APP_VERSION__: string;
