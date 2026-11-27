import type { MaybePromise } from "../types";
import type { EvenApp } from "./create";

export type Route = ReturnType<typeof defineRoute>;

export function defineRoute(
  route: (args: {
    app: EvenApp;
    params: Record<string, string>;
    url: URL;
  }) => MaybePromise<void | (() => void)>,
) {
  return route;
}
