import { createEvenApp } from "./create";
import { allDecksRoute } from "./routes/all-decks-route";
import { deckRoute } from "./routes/deck-route";
import { homeRoute } from "./routes/home-route";

export const evenApp = createEvenApp({
  routes: {
    "/home": homeRoute,
    "/all": allDecksRoute,
    "/deck/:id": deckRoute,
  },
});
