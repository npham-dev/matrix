import { createRoute } from "../route";

// /deck/:id?mode=cram,review
export const deckRoute = createRoute((app) => ({
  mount() {
    app.appendTextContainer();
    app.renderText("hi we're in a deck!");
  },
}));
