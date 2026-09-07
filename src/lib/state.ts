import { proxy, ref } from "valtio";

import { EvenApp } from "./even-app";
import { MochiClient, type MochiDeck } from "./mochi-client";

export type State = {
  isLoaded: boolean;
  evenApp: EvenApp;
  localStorage: {
    settings: {
      apiKey: string;
    };
    deck: MochiDeck;
  };

  currentDeckId: string;
};

export const state = proxy<State>({
  isLoaded: false,
  evenApp: ref(new EvenApp()),
  localStorage: {
    settings: {
      apiKey: "",
    },
    deck: MochiClient.createRootDeck(),
  },
  currentDeckId: MochiClient.DECK_ROOT_ID,
});

export function initMiddleware<T extends (...args: any) => any>(fn: T) {
  return async function replacementMethod(...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> {
    await state.evenApp.init();
    return fn(...args);
  };
}
