// Runs before the rest of the app (first import in main.js): in demo mode it
// swaps the browser storage for a memory storage with the sample user, so
// every module reads the demo data and the real data stays untouched.
// Only on the dev server (`npm run dev`, then open `?demo`), for screenshots:
// the live app and the iOS app have no sample data.
import { fillDemoStorage, isDemoUrl, memoryStorage } from "./demo.js";

function startDemo() {
  if (!import.meta.env?.DEV || !isDemoUrl(globalThis.location?.search ?? "")) {
    return false;
  }
  try {
    const storage = fillDemoStorage(memoryStorage());
    Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
    return globalThis.localStorage === storage;
  } catch (error) {
    // The browser does not allow it: open the normal app instead.
    console.warn("Demo mode is not available in this browser:", error);
    return false;
  }
}

export const DEMO = startDemo();
