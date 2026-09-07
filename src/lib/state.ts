import { proxy, ref } from "valtio";

import { EvenApp } from "./even-app";

export type State = {
  isLoaded: boolean;
  settings: {
    apiKey: string;
  };
  evenApp: EvenApp;
};

export const state = proxy<State>({
  isLoaded: false,
  settings: {
    apiKey: "",
  },
  evenApp: ref(new EvenApp()),
});

export function hydrateStateMiddleware<T extends (...args: any) => any>(fn: T) {
  return async function replacementMethod(...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> {
    await state.evenApp.init();
    return fn(...args);
  };
}
