import { subscribe } from "valtio";

import { debounce } from "../debounced";
import { store } from "../store";
import { EvenApp } from "./create";
import { cards } from "./routes/cards";
import { onboarding } from "./routes/onboarding";

export const evenApp = new EvenApp({
  routes: {
    "/": cards,
    "/decks/:deckId": cards,
    "/onboarding": onboarding,
  },
});

const LOCAL_STORAGE_KEY = "localStorage" as const;
const unsubscribers = new Set<Function>();

// apply to all loaders
// ensures bridge is active before even rendering any pages
export function withEvenApp<T extends (...args: any) => any>(fn: T) {
  return async function replacementMethod(...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> {
    await evenApp.init();

    const bridge = evenApp.getBridge();
    if (!bridge) {
      store.isLoaded = false;
      throw new Error("Even App bridge failed to initialize");
    }

    store.isLoaded = true;

    // synchronize local storage with even app bridge
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    unsubscribers.clear();

    const localStorage = await bridge.getLocalStorage(LOCAL_STORAGE_KEY);
    try {
      Object.assign(store.localStorage, JSON.parse(localStorage || "{}"));
    } catch (error) {
      console.error(error);
    }

    unsubscribers.add(
      subscribe(
        store.localStorage,
        debounce(() => {
          evenApp
            .getBridge()
            ?.setLocalStorage(LOCAL_STORAGE_KEY, JSON.stringify(store.localStorage));
        }, 500),
      ),
    );

    return fn(...args);
  };
}
