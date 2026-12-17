import { vi } from 'vitest';

// Use the browser storage provided by jsdom on Node versions with a native localStorage global.
vi.stubGlobal('localStorage', globalThis.jsdom.window.localStorage);
