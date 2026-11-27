import { defineRoute } from "../route";

export const onboarding = defineRoute(({ app }) => {
  app.upgrade("Welcome to Matrix.\nTo continue, we need your Mochi API key.");
});
