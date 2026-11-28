import { proxy, subscribe } from "valtio";

import { cardsWithProgress } from "../../store";
import { progressBar, shuffle } from "../../utils";
import { defineRoute } from "../route";
import { getCurrentDeck } from "./cards";

// handles cram/:id
export const cram = defineRoute(async ({ app, params }) => {
  const currentDeck = await getCurrentDeck(params.deckId);

  const state = proxy({
    cards: shuffle(cardsWithProgress(currentDeck.cards)),
    cardIdx: 0,
    sideIdx: 0,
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
        Object.assign(state.cards, {
          cards: shuffle(cardsWithProgress(currentDeck.cards)),
          cardIdx: 0,
          sideIdx: 0,
        });
      },
    },
  ]);

  function render() {
    if (currentDeck.cards.length === 0) {
      // the deck itself is empty
      return "This deck doesn't contain any cards.";
    } else if (state.cardIdx >= state.cards.length) {
      // no more cards to review
      return "You're finished reviewing this deck.";
    }

    // TODO: go beyond text interfaces and actually add cool interface elements
    // for now we make a lil progress bar but it could be better

    return `${progressBar(state.cardIdx / state.cards.length, 25)}\n${state.cards[state.cardIdx].sides[state.sideIdx]}`;
  }

  app.upgrade(render());
  const unsubscribe = subscribe(state, () => app.upgrade(render()));

  app.emitter.on("click", () => {
    if (state.cardIdx >= state.cards.length) {
      return;
    }

    if (state.sideIdx < state.cards[state.cardIdx].sides.length - 1) {
      state.sideIdx++;
    } else {
      state.cardIdx++;
      state.sideIdx = 0;
    }
  });

  app.emitter.on("doubleClick", () => {
    state.sideIdx--;
    if (state.sideIdx <= 0) {
      state.cardIdx = Math.max(state.cardIdx - 1, 0);
      state.sideIdx = state.cards[state.cardIdx].sides.length - 1;
    }
  });

  return () => {
    app.emitter.all.clear();
    unsubscribe();
  };
});
