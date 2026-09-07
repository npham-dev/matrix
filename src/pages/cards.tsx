import { Button, Text, IconButton, StatusBanner, View } from "@koide-labs/ui";
import { useMemo } from "react";
import { Link, redirect, useLoaderData, useParams } from "react-router";
import { useSnapshot } from "valtio";

import { AppShell } from "../components/app-shell";
import { MochiClient, type MochiDeck } from "../lib/mochi-client";
import { initMiddleware, state } from "../lib/state";

export function Cards() {
  const currentDeckId = useParams().deckId || MochiClient.DECK_ROOT_ID;
  const currentDeck = useMemo(() => {
    // traverse tree to find current deck
    if (currentDeckId == MochiClient.DECK_ROOT_ID) {
      return state.localStorage.deck;
    }

    const stack: MochiDeck[] = [state.localStorage.deck];
    while (stack.length > 0) {
      const currentDeck = stack.pop()!;
      if (currentDeck.id === currentDeckId) {
        return currentDeck;
      }
      stack.push(...currentDeck.children);
    }
    return null;
  }, [currentDeckId]);

  return (
    <AppShell
      actions={
        <>
          <Button leftIcon="calendar-check-line" interactive="primary_fill">
            Due today
          </Button>
        </>
      }
      className="gap-2"
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          {currentDeckId === MochiClient.DECK_ROOT_ID ? null : (
            <>
              <IconButton
                icon="arrow-left-line"
                alt="Go back"
                size="sm"
                render={
                  <Link
                    to={currentDeck?.["parent-id"] ? `/decks/${currentDeck["parent-id"]}` : "/"}
                  />
                }
                nativeButton={false}
              />
              <Text className="flex-1">{currentDeck?.name || "Untitled Deck"}</Text>
            </>
          )}
        </View>
        <View className="flex-row gap-2">
          <Button leftIcon="inbox-2-line">Review</Button>
          <Button leftIcon="flashlight-line">Cram</Button>
        </View>
      </View>

      {!currentDeck ? (
        <StatusBanner
          size="md"
          icon="error-warning-line"
          description="Deck not found."
          color="negative"
        />
      ) : (
        <View className="grid grid-cols-2 gap-2">
          {currentDeck.children.map((deck) => (
            <Button
              key={deck.id}
              className="justify-start text-left"
              leftIcon="book-line"
              render={<Link to={`/decks/${deck.id}`} />}
              nativeButton={false}
            >
              <Text className="flex-1">{deck.name}</Text>
            </Button>
          ))}
        </View>
      )}
    </AppShell>
  );
}

export const loader = initMiddleware(async () => {
  const apiKey = "08696d7cd7dd64c686e1206a";
  if (!apiKey) {
    return redirect("/onboarding");
  }

  if (state.localStorage.deck.children.length === 0) {
    console.log("fetching decks");
    const client = new MochiClient(apiKey);
    state.localStorage.deck = await client.getAllDecks();
  }

  return {
    cards: [],
  };
});
