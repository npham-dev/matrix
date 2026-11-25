import { createEvenApp } from "./create";
import { homeRoute } from "./routes/home-route";

export const evenApp = createEvenApp({
  routes: {
    "/home": homeRoute,
  },
});
