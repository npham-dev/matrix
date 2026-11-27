import { createRoute } from "../route";

export const onboarding = createRoute((app) => ({
  menu: [],
  mount() {
    app.renderText("Welcome to Matrix.\nTo continue, we need your Mochi API key.");
  },
}));
