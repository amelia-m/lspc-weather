/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_FIXTURES?: string;
  /** Which report a fixture build shows: unset for the fair one, "ifr" for
   *  the low one (src/api/fixtures/iemCurrent.ts). */
  readonly VITE_FIXTURE_SCENARIO?: string;
  readonly VITE_NWS_BASE?: string;
  readonly VITE_IEM_BASE?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
