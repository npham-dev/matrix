import { Button, IconButton, StatusBanner, View } from "@koide-labs/ui";
import { Link, redirect, useLoaderData } from "react-router";

import { AppShell } from "../components/app-shell";
import { state } from "../lib/state";

export function Cards() {
  const { cards } = useLoaderData<typeof loader>();

  return (
    <AppShell
      actions={
        <>
          <Button leftIcon="calendar-check-line" interactive="primary_fill">
            Due today
          </Button>
          <Button leftIcon="inbox-2-line">Review</Button>
        </>
      }
    >
      {cards.length === 0 ? (
        <StatusBanner
          size="md"
          icon="error-warning-line"
          description="You don't have any flashcards yet."
        />
      ) : null}
    </AppShell>
  );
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
