import { proxy, subscribe } from "valtio";

import { cardsWithProgress } from "../../store";
import { shuffle } from "../../utils";
import { defineRoute } from "../route";
import { getCurrentDeck } from "./cards";

// handles cram/:id
export const cram = defineRoute(async ({ app, params }) => {
  const currentDeck = await getCurrentDeck(params.deckId);

  const state = proxy({
    cards: shuffle(cardsWithProgress(currentDeck.cards)),
  });

  app.setup([
    {
      text: "Back",
      onClick() {
        app.back();
      },
    },
    {
      text: "Restart",
      onClick() {
        state.cards = shuffle(cardsWithProgress(currentDeck.cards));
      },
    },
  ]);

  function render() {
    if (currentDeck.cards.length === 0) {
      // the deck itself is empty
      return "This deck doesn't contain any cards.";
    } else if (state.cards.length === 0) {
      // no more cards to review
      return "You're finished reviewing this deck.";
    }
    return state.cards[0].sides[0];
  }

  app.upgrade(render());
  const unsubscribe = subscribe(state, () => app.upgrade(render()));

  app.emitter.on("click", () => {
    const currentCard = state.cards[0];
    if (currentCard.sides.length > 1) {
      currentCard.sides.shift();
    } else {
      state.cards.shift();
    }
  });

  return () => {
    app.emitter.all.clear();
    unsubscribe();
  };
});
