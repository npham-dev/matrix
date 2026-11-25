import { createRoute } from "../route";

export const homeRoute = createRoute((app) => ({
  mount() {
    // TODO: this doesn't work out of the box rn because we have to add the text container first
    // may be worth adding hyperscript?
    //
    // even.text({ width: "hello", ref: "uuid" },
    //  "Hello World!",
    // )

    // app.getElementById("uuid").textContent = "whatever"
    // this should find the closest descendant text thingy to set

    app.renderText("Hello!");
  },
}));
