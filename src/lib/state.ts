import { proxy } from "valtio";

export type State = {
  isLoaded: boolean;
  settings: {
    apiKey: string;
  };
};

export const state = proxy<State>({
  isLoaded: false,
  settings: {
    apiKey: "",
  },
});

export async function hydrateState() {}
