import { createRoute } from "../route";

// TODO: may be worth adding hyperscript?
// imagine:
// even.text({ width: "hello", ref: "uuid" },
//  "Hello World!",
// )

export const homeRoute = createRoute((app) => ({
  menu: [],
  mount() {
    app.appendTextContainer();
    app.renderText("Welcome!");
  },
}));
