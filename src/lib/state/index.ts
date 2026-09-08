import { proxy, ref } from "valtio";

import { MochiClient, type MochiCard, type MochiDeck } from "../mochi-client";
import { EvenApp } from "./even-app";

export type State = {
  isLoaded: boolean;
  evenApp: EvenApp;

  reviewing: {
    deckId: string;
    cards: MochiCard[];
    cardIdx: number;
  } | null;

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

  reviewing: null,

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

export async function refreshDeck(deckId: string, forceRefresh: boolean = false) {
  if (
    forceRefresh ||
    state.localStorage.deck.decks.length === 0 ||
    daysPassed(state.localStorage.lastFetched)
  ) {
    const client = new MochiClient(state.localStorage.apiKey);
    const allDecks = await client.getAllDecks();
    if (!allDecks) {
      return;
    }

    state.localStorage.lastFetched = Date.now();
    state.localStorage.deck = allDecks;

    // root deck doesn't have any cards associated with it
    if (deckId === MochiClient.DECK_ROOT_ID) {
      return;
    }

    const deck = findDeck(deckId);
    if (!deck) {
      return;
    }

    const deckCards = await client.getCards(deck.id);
    if (!deckCards) {
      return;
    }

    deck.cards = deckCards;
  }
}

/**
 * Does the number of days passed from last fetched exceed daysDiffThreshold?
 */
export function daysPassed(lastFetched: number, daysDiffThreshold = 1) {
  const daysDiff = (new Date().getTime() - lastFetched) / (1000 * 60 * 60 * 24);
  return daysDiff >= daysDiffThreshold;
}
