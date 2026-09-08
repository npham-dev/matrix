import {
  Button,
  Text,
  IconButton,
  StatusBanner,
  View,
  Popover,
  Separator,
  Surface,
  useToastManager,
} from "@koide-labs/ui";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { Link, redirect, useParams, type LoaderFunctionArgs } from "react-router";
import { snapshot, useSnapshot } from "valtio";

import { AppShell } from "../components/app-shell";
import { Markdown } from "../components/markdown";
import { useLoading } from "../hooks/use-loading";
import { MarkdownParser } from "../lib/markdown-parser";
import { MarkdownRenderer } from "../lib/markdown-renderer";
import { MochiClient } from "../lib/mochi-client";
import { shuffle } from "../lib/shuffle";
import {
  state,
  findDeck,
  withEvenApp,
  refreshAllDecks,
  refreshDeckCards,
  cardsWithProgress,
} from "../lib/state";
import { withDefaults } from "../lib/with-defaults";

export function Cards() {
  const currentDeckId = useParams().deckId || MochiClient.DECK_ROOT_ID;
  const currentDeck = useMemo(
    () => findDeck(state.localStorage.deck, currentDeckId),
    [currentDeckId],
  );

  const canReview = (currentDeck?.cards.length || 0) > 0;

  useEffect(() => {
    const emitter = state.evenApp.emitter;
    emitter.on("click", renderNextCard);
    return () => {
      state.reviewing = null;
      emitter.off("click", renderNextCard);
    };
  }, []);

  const renderNextCard = useEffectEvent(() => {
    if (!state.reviewing) {
      return;
    }

    if (state.reviewing.cards.length === 0) {
      state.evenApp.renderText("You've finished reviewing this deck.");
      return;
    }

    const currentCard = state.reviewing.cards[0];
    console.log(snapshot(currentCard));
    const side = currentCard.sides.shift();
    if (!side) {
      // the card had no sides, pop off cards & retry
      state.reviewing.cards.shift();
      renderNextCard();
      return;
    }

    state.evenApp.renderText(side);
  });

  function startCramSession() {
    if (!currentDeck) {
      return;
    }

    const cards = shuffle(cardsWithProgress(currentDeck.cards));
    state.reviewing = { deckId: currentDeckId, cards };
    renderNextCard();
  }

  const refreshDeckInner = useLoading(
    useEffectEvent(async () => {
      await refreshAllDecks(true);
      await refreshDeckCards(currentDeckId, true);
    }),
  );

  return (
    <AppShell actions={<DueTodayButton />} className="gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2 overflow-hidden">
          {currentDeckId === MochiClient.DECK_ROOT_ID ? (
            <Text size="lg">Home</Text>
          ) : (
            <>
              <IconButton
                icon="arrow-left-line"
                alt="Go back"
                render={
                  <Link
                    to={currentDeck?.["parent-id"] ? `/decks/${currentDeck["parent-id"]}` : "/"}
                  />
                }
                nativeButton={false}
              />
              <Text size="lg" className="flex-1">
                {currentDeck?.name || "Untitled Deck"}
              </Text>
            </>
          )}
        </View>
        <View className="flex-row gap-2">
          <Button leftIcon="inbox-2-line" disabled={!canReview}>
            Review
          </Button>
          <Popover
            trigger={<IconButton icon="more-2-line" alt="More options" />}
            className="gap-0 p-1"
          >
            <PopoverItem
              leftIcon="flashlight-line"
              disabled={!canReview}
              onClick={startCramSession}
            >
              Cram
            </PopoverItem>
            <PopoverItem leftIcon="play-line" disabled={!canReview}>
              Stream
            </PopoverItem>
            <Separator className="my-1" />
            <PopoverItem
              leftIcon="refresh-line"
              loading={refreshDeckInner.loading}
              onClick={refreshDeckInner.method}
            >
              Refresh Deck
            </PopoverItem>
          </Popover>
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
        <View className="gap-2">
          {currentDeck.decks.length > 0 ? (
            <View className="grid grid-cols-2 gap-2">
              {currentDeck.decks.map((deck) => (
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
          ) : null}

          {currentDeck.cards.map((card) => (
            <Surface key={card.id} elevated className="rounded-default p-2">
              <Markdown content={card.content} />
            </Surface>
          ))}
        </View>
      )}
    </AppShell>
  );
}

const PopoverItem = withDefaults(Button, {
  interactive: "no-fill",
  className: "justify-start text-left px-2",
});

function DueTodayButton() {
  const [loading, setLoading] = useState(false);

  async function refreshDueCards() {
    setLoading(true);
    const dueTodayCards = await new MochiClient(state.localStorage.apiKey).getDueCards();
    if (dueTodayCards) {
      state.localStorage.dueToday.lastFetched = Date.now();
      state.localStorage.dueToday.cards = dueTodayCards;
    }
    setLoading(false);
  }

  return (
    <Button
      interactive="primary_fill"
      leftIcon={loading ? "spinner" : "calendar-check-line"}
      loading={loading}
      onClick={() => {
        if (
          state.localStorage.dueToday.cards.length === 0 ||
          daysPassed(state.localStorage.dueToday.lastFetched)
        ) {
          refreshDueCards();
        }
      }}
    >
      Due today
    </Button>
  );
}

/**
 * Does the number of days passed from last fetched exceed daysDiffThreshold?
 */
function daysPassed(lastFetched: number, daysDiffThreshold = 1) {
  const daysDiff = (new Date().getTime() - lastFetched) / (1000 * 60 * 60 * 24);
  return daysDiff >= daysDiffThreshold;
}

export const loader = withEvenApp(async ({ params }: LoaderFunctionArgs) => {
  const apiKey = state.localStorage.apiKey;
  if (!apiKey) {
    return redirect("/onboarding");
  }

  const currentDeckId = params.deckId || MochiClient.DECK_ROOT_ID;
  await refreshAllDecks();
  await refreshDeckCards(currentDeckId);
});
