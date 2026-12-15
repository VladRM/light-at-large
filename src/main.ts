import './ui/fonts';
import './style.css';
import { LightAtLargeApp } from './app/LightAtLargeApp';
import type { DebugConsoleApi } from './debug/types';

/** DEV-only debug handle (`window.__lal`) for console poking and browser tests; src/debug adds its API on load. */
interface LalDebugHandle extends Partial<DebugConsoleApi> {
  app: LightAtLargeApp;
}
declare global {
  interface Window {
    __lal?: LalDebugHandle;
  }
}

const app = new LightAtLargeApp();
if (import.meta.env.DEV) {
  const handle: LalDebugHandle = { app };
  window.__lal = handle;
  // Dynamic import inside the DEV branch: production builds drop the branch, so src/debug is never bundled.
  void import('./debug/DebugTools').then(({ createDebugTools }) => {
    Object.assign(handle, app.attachDebug(createDebugTools).console);
  });
}
