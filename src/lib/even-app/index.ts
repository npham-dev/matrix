import { createEvenApp } from "./create";
import { deckRoute } from "./routes/deck-route";
import { homeRoute } from "./routes/home-route";

export const evenApp = createEvenApp({
  routes: {
    "/": homeRoute,
    "/deck/:id": deckRoute,
  },
});
