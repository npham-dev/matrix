import { MochiClient } from "../../mochi-client";
import { findDeck, refreshAllDecks, refreshDeckCards, store } from "../../store";
import { defineRoute } from "../route";

const PAGE_SIZE = 7;

/*
createRoute(({ params }) => {
  function update() {}

  app.setMenu([
    { text: "Cram" },
  ])
  app.render()

  return () => {
    app.emitter.all.off()
  }
})
*/

// handles / and /decks/:id
export const cards = defineRoute(({ app, params }) => {
  const currentDeckId = params.deckId || MochiClient.DECK_ROOT_ID;
  const currentDeck = findDeck(undefined, currentDeckId) || store.localStorage.deck;
  let index = 0;

  function render() {
    const currentPage = Math.floor(index / PAGE_SIZE);
    const start = currentPage * PAGE_SIZE;

    const childDeckList = currentDeck.decks
      .map((deck, i) => (index === i ? "● " : "○ ") + deck.name)
      .slice(start, start + PAGE_SIZE);

    // TODO: add indicator if more to scroll up or down

    return `${currentDeck.name} (${currentDeck.cards.length} cards found)\n${childDeckList.join("\n")}`;
  }

  app.emitter.on("scrollBottom", () => {
    index = Math.min(index + 1, currentDeck.decks.length - 1);
    app.upgrade(render());
  });

  app.emitter.on("scrollTop", () => {
    if (index === 0) {
      // if you're at the top, navigate backwards
      app.back();
      return;
    }

    index = Math.max(index - 1, 0);
    app.upgrade(render());
  });

  app.emitter.on("click", async () => {
    // TODO: I copied this from the cards loader
    // maybe we can add loaders like from Remix to this route interface?
    const deckId = currentDeck.decks[index].id;
    await refreshAllDecks();
    await refreshDeckCards(deckId);
    app.navigateTo(`/decks/${deckId}`);
  });

  app.setNavigation([
    {
      text: "Cram",
      href: "/",
    },
  ]);
  app.upgrade(render());

  return () => {
    app.emitter.all.clear();
  };
});
