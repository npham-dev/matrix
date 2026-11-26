import { proxy } from "valtio";

import { MarkdownParser } from "../markdown-parser";
import { MarkdownRenderer } from "../markdown-renderer";
import { MochiClient, type MochiCard, type MochiDeck } from "../mochi-client";

type MochiCardWithProgress = MochiCard & {
  sides: string[];
};

export type Store = {
  isLoaded: boolean;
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

export const store = proxy<Store>({
  isLoaded: false,
  localStorage: createDefaultLocalStorage(),
});

export function createDefaultLocalStorage(): Store["localStorage"] {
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

// return true from the callback to exit early
export function traverseDeck(
  rootDeck: MochiDeck = store.localStorage.deck,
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
  rootDeck: MochiDeck = store.localStorage.deck,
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
    store.localStorage.deck.decks.length === 0 ||
    daysPassed(store.localStorage.lastFetched)
  ) {
    const client = new MochiClient(store.localStorage.apiKey);
    const allDecks = await client.getAllDecks();
    if (!allDecks) {
      return;
    }

    store.localStorage.lastFetched = Date.now();
    mergeDecks(store.localStorage.deck, allDecks);
  }
}

export async function refreshDeckCards(deckId: string | MochiDeck, forceRefresh = false) {
  // root deck doesn't have any cards associated with it, so we can exit
  if (deckId === MochiClient.DECK_ROOT_ID) {
    return;
  }

  const deck = typeof deckId === "string" ? findDeck(store.localStorage.deck, deckId) : deckId;
  if (!deck) {
    return;
  }

  // TODO probably store lastFetched on the deck
  // currently as a heurestic we just check how many cards there are
  if (forceRefresh || deck.cards.length === 0) {
    const client = new MochiClient(store.localStorage.apiKey);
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
