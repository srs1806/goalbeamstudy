/// <reference types="vite/client" />

declare const __ENABLE_FALLING_SNOW__: boolean;

interface ImportMetaEnv {
  readonly VITE_ENABLE_FALLING_SNOW?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
