import { subscribe } from "valtio";

import { debounce } from "../debounced";
import { store } from "../store";
import { EvenApp } from "./create";
import { cards } from "./routes/cards";
import { cram } from "./routes/cram";
import { onboarding } from "./routes/onboarding";

export const evenApp = new EvenApp({
  routes: {
    "/": cards,
    "/decks/:deckId": cards,
    "/onboarding": onboarding,

    // action based routes
    // tbh you wouldn't do this is in a normal application, but routing
    // is a really convenient way of organizing state
    "/cram/:deckId": cram,
  },
});

const LOCAL_STORAGE_KEY = "localStorage" as const;
const unsubscribers = new Set<Function>();

/**
 * You should apply this to all loaders!
 * It ensures the Even bridge is active before even rendering anything
 */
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
