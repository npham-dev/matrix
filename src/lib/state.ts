import { proxy, ref } from "valtio";

import { EvenApp } from "./even-app";
import { MochiClient, type MochiCard, type MochiDeck } from "./mochi-client";

export type State = {
  isLoaded: boolean;
  evenApp: EvenApp;
  localStorage: {
    // settings
    apiKey: string;
    confirmReviews: boolean;
    syncProgress: boolean;
    enableNodding: boolean;

    lastFetched: number;
    deck: MochiDeck;

    dueToday: {
      lastFetched: number;
      cards: MochiCard[];
    };
  };
};

export const state = proxy<State>({
  isLoaded: false,
  evenApp: ref(new EvenApp()),
  localStorage: {
    apiKey: "",
    confirmReviews: false,
    syncProgress: true,
    enableNodding: false,

    lastFetched: 0,
    deck: MochiClient.createRootDeck(),
    dueToday: {
      lastFetched: 0,
      cards: [],
    },
  },
});

export function withEvenApp<T extends (...args: any) => any>(fn: T) {
  return async function replacementMethod(...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> {
    await state.evenApp.init();
    return fn(...args);
  };
}

export function findDeck(
  deckId: string | undefined | null,
  rootDeck: MochiDeck = state.localStorage.deck,
) {
  if (deckId == MochiClient.DECK_ROOT_ID) {
    return rootDeck;
  } else if (!deckId) {
    return null;
  }

  // traverse tree to find current deck
  const stack: MochiDeck[] = [rootDeck];
  while (stack.length > 0) {
    const currentDeck = stack.pop()!;
    if (currentDeck.id === deckId) {
      return currentDeck;
    }
    stack.push(...currentDeck.decks);
  }

  return null;
}
