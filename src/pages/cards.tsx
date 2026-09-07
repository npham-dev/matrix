import { StatusBanner } from "@koide-labs/ui";
import { redirect, useLoaderData } from "react-router";

import { state } from "../lib/state";

export function Cards() {
  const { cards } = useLoaderData<typeof loader>();

  if (cards.length === 0) {
    return (
      <StatusBanner
        size="md"
        icon="error-warning-line"
        description="You don't have any flashcards yet."
      />
    );
  }

  return <p>hi</p>;
}

export async function loader() {
  const apiKey = state.settings.apiKey;
  if (!apiKey) {
    return redirect("/onboarding");
  }

  return {
    cards: [],
  };
}
