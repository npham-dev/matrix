import { useLoaderData } from "react-router";

import { state } from "../components/state";

export function Cards() {
  const loaderData = useLoaderData<typeof loader>();

  return <p>hi</p>;
}

export async function loader() {
  const apiKey = state.settings.apiKey;
  if (!apiKey) {
  }
}
