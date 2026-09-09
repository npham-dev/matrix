import { proxy, ref } from "valtio";

import { MarkdownParser } from "../markdown-parser";
import { MarkdownRenderer } from "../markdown-renderer";
import { MochiClient, type MochiCard, type MochiDeck } from "../mochi-client";
import { EvenApp, EvenAppPage } from "./even-app";

type MochiCardWithProgress = MochiCard & {
  sides: string[];
};

export type State = {
  isLoaded: boolean;
  evenApp: EvenApp;

  page:
    | {
        type: EvenAppPage.ALL_DECKS;
        index: number;
        currentDeck: MochiDeck;
      }
    | {
        type: EvenAppPage.CRAM;
        cards: MochiCardWithProgress[];
      }
    | {
        type: EvenAppPage.HOME;
      };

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
  page: { type: EvenAppPage.HOME },
  localStorage: createDefaultLocalStorage(),
});

export function createDefaultLocalStorage(): State["localStorage"] {
  return {
    apiKey: "",
    confirmReviews: false,
    syncProgress: false,
    enableNodding: false,

    lastFetched: 0,
    deck: MochiClient.createRootDeck(),
    dueToday: {
      lastFetched: 0,
      cards: [],
    },
  };
}

export function withEvenApp<T extends (...args: any) => any>(fn: T) {
  return async function replacementMethod(...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> {
    await state.evenApp.init();
    return fn(...args);
  };
}

// return true from the callback to exit early
export function traverseDeck(
  rootDeck: MochiDeck = state.localStorage.deck,
  cb: (deck: MochiDeck) => unknown,
) {
  const stack: MochiDeck[] = [rootDeck];
  while (stack.length > 0) {
    const currentDeck = stack.pop()!;
    const result = Boolean(cb(currentDeck));
    if (result) {
      return currentDeck;
    }
    stack.push(...currentDeck.decks);
  }
  return null;
}

export function findDeck(
  rootDeck: MochiDeck = state.localStorage.deck,
  deckId: string | undefined | null = MochiClient.DECK_ROOT_ID,
) {
  if (deckId == MochiClient.DECK_ROOT_ID) {
    return rootDeck;
  } else if (!deckId) {
    return null;
  }

  return traverseDeck(rootDeck, (deck) => {
    return deck.id === deckId;
  });
}

export async function refreshAllDecks(forceRefresh: boolean = false) {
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
    mergeDecks(state.localStorage.deck, allDecks);
  }
}

export async function refreshDeckCards(deckId: string | MochiDeck, forceRefresh = false) {
  // root deck doesn't have any cards associated with it, so we can exit
  if (deckId === MochiClient.DECK_ROOT_ID) {
    return;
  }

  const deck = typeof deckId === "string" ? findDeck(state.localStorage.deck, deckId) : deckId;
  if (!deck) {
    return;
  }

  // TODO probably store lastFetched on the deck
  // currently as a heurestic we just check how many cards there are
  if (forceRefresh || deck.cards.length === 0) {
    const client = new MochiClient(state.localStorage.apiKey);
    const deckCards = await client.getCards(deck.id);
    if (!deckCards) {
      return;
    }

    deck.cards = deckCards;
  }
}

export function cardsWithProgress(cards: MochiCard[]) {
  return cards.map((card) => {
    const contentNodes = new MarkdownParser().parse(card.content);
    const renderer = new MarkdownRenderer();
    return {
      ...card,
      sides: renderer.renderAll(contentNodes),
    } satisfies MochiCardWithProgress;
  });
}

// newDeck is guaranteed to be the latest version of all decks, but it won't have cards
// so, we take the cards from the old deck and shove them in
function mergeDecks(baseDeck: MochiDeck, newDeck: MochiDeck) {
  // flatten base deck into
  // { "deck-id": MochiDeck }
  //
  // then we loop over new deck & update each key

  const flattenedBase: Record<string, MochiDeck> = {};
  traverseDeck(baseDeck, (deck) => {
    flattenedBase[deck.id] = deck;
  });

  traverseDeck(newDeck, (deck) => {
    if (!(deck.id in flattenedBase)) {
      return;
    }

    deck.cards = flattenedBase[deck.id].cards;
  });

  // basically replace base deck
  Object.assign(baseDeck, newDeck);
}

/**
 * Does the number of days passed from last fetched exceed daysDiffThreshold?
 */
export function daysPassed(lastFetched: number, daysDiffThreshold = 1) {
  const daysDiff = (new Date().getTime() - lastFetched) / (1000 * 60 * 60 * 24);
  return daysDiff >= daysDiffThreshold;
}
