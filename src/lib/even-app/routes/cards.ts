import { snapshot } from "valtio";

import { evenApp } from "..";
import { MochiClient } from "../../mochi-client";
import { findDeck, refreshAllDecks, refreshDeckCards, store } from "../../store";
import { createRoute } from "../route";

// TODO: may be worth adding hyperscript?
// imagine:
// even.text({ width: "hello", ref: "uuid" },
//  "Hello World!",
// )

const PAGE_SIZE = 7;

// handles / and /decks/:id
export const cards = createRoute((app) => ({
  menu: [
    {
      text: "Cram",
      href: "",
    },
    {
      text: "Review",
      href: "",
    },
  ],
  mount({ params }) {
    const currentDeckId = params.deckId || MochiClient.DECK_ROOT_ID;
    const currentDeck = findDeck(undefined, currentDeckId) || store.localStorage.deck;
    let index = 0;

    console.log(snapshot(currentDeck), currentDeckId, params);

    function render() {
      const currentPage = Math.floor(index / PAGE_SIZE);
      const start = currentPage * PAGE_SIZE;

      const childDeckList = currentDeck.decks
        .map((deck, i) => (index === i ? "● " : "○ ") + deck.name)
        .slice(start, start + PAGE_SIZE);

      // TODO: add indicator if more to scroll up or down

      return `${currentDeck.name} (${currentDeck.cards.length} cards found)\n${childDeckList.join("\n")}`;
    }

    evenApp.emitter.on("scrollBottom", () => {
      index = Math.min(index + 1, currentDeck.decks.length - 1);
      app.renderText(render());
    });

    evenApp.emitter.on("scrollTop", () => {
      if (index === 0) {
        // if you're at the top, navigate backwards
        evenApp.back();
        return;
      }

      index = Math.max(index - 1, 0);
      app.renderText(render());
    });

    evenApp.emitter.on("click", async () => {
      // TODO: I copied this from the cards loader
      // maybe we can add loaders like from Remix to this route interface?
      const deckId = currentDeck.decks[index].id;
      await refreshAllDecks();
      await refreshDeckCards(deckId);
      evenApp.navigateTo(`/decks/${deckId}`);
    });

    app.renderText(render());
  },
  unmount() {
    evenApp.emitter.all.clear();
  },
}));
