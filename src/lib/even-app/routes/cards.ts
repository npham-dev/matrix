import { proxy, subscribe } from "valtio";

import { MochiClient } from "../../mochi-client";
import { findDeck, refreshAllDecks, refreshDeckCards, store } from "../../store";
import { defineRoute } from "../route";

const PAGE_SIZE = 7;

export async function getCurrentDeck(deckId: string = MochiClient.DECK_ROOT_ID) {
  const currentDeck = findDeck(undefined, deckId) || store.localStorage.deck;

  // TODO: I copied this from the cards loader
  // maybe we can add loaders like from Remix to this route interface?
  await refreshAllDecks();
  await refreshDeckCards(deckId);

  return currentDeck;
}

// handles / and /decks/:id
export const cards = defineRoute(async ({ app, params }) => {
  const currentDeck = await getCurrentDeck(params.deckId);

  const state = proxy({
    index: 0,
  });

  function render() {
    const currentPage = Math.floor(state.index / PAGE_SIZE);
    const start = currentPage * PAGE_SIZE;

    const childDeckList = currentDeck.decks
      .map((deck, i) => (state.index === i ? "● " : "○ ") + deck.name)
      .slice(start, start + PAGE_SIZE);

    // TODO: add indicator if more to scroll up or down

    return `${currentDeck.name} (${currentDeck.cards.length} cards found)\n${childDeckList.join("\n")}`;
  }

  app.emitter.on("scrollBottom", () => {
    state.index = Math.min(state.index + 1, currentDeck.decks.length - 1);
  });

  app.emitter.on("scrollTop", () => {
    if (state.index === 0) {
      // if you're at the top, navigate backwards
      app.back();
      return;
    }

    state.index = Math.max(state.index - 1, 0);
  });

  app.emitter.on("click", async () => {
    if (currentDeck.decks.length === 0) {
      return;
    }

    app.navigateTo(`/decks/${currentDeck.decks[state.index].id}`);
  });

  app.emitter.on("doubleClick", () => {
    app.navigateTo(`/cram/${currentDeck.id}`);
  });

  app.setup([
    {
      text: "Cram",
      href: () => `/cram/${currentDeck.id}`,
    },
  ]);

  app.upgrade(render());
  const unsubscribe = subscribe(state, () => app.upgrade(render()));

  return () => {
    app.emitter.all.clear();
    unsubscribe();
  };
});
