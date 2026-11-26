import {
  Button,
  Text,
  IconButton,
  StatusBanner,
  View,
  Popover,
  Separator,
  Surface,
} from "@koide-labs/ui";
import { useCallback, useMemo } from "react";
import { Link, redirect, useParams, type LoaderFunctionArgs } from "react-router";

import { AppShell } from "../components/app-shell";
import { Markdown } from "../components/markdown";
import { useLoading } from "../hooks/use-loading";
import { withEvenApp } from "../lib/even-app";
import { MochiClient } from "../lib/mochi-client";
import { findDeck, refreshAllDecks, refreshDeckCards, store } from "../lib/store";
// import {
//   state,
//   findDeck,
//   withEvenApp,
//   refreshAllDecks,
//   refreshDeckCards,
//   cardsWithProgress,
//   traverseDeck,
// } from "../lib/state";
// import { shuffle } from "../lib/utils";
import { withDefaults } from "../lib/with-defaults";

export function Cards() {
  const currentDeckId = useParams().deckId || MochiClient.DECK_ROOT_ID;
  const currentDeck = useMemo(
    () => findDeck(undefined, currentDeckId) || store.localStorage.deck,
    [currentDeckId],
  );

  const canReview = (currentDeck?.cards.length || 0) > 0;

  // const evenRouter = useEvenRouter(
  //   useMemo(
  //     () => ({
  //       [EvenAppPage.HOME]: {
  //         init: () => ({}),
  //         render: () => "Welcome to Matrix.\nOpen the menu to get started.",
  //       },
  //       [EvenAppPage.CRAM]: {
  //         init() {
  //           if (currentDeck.cards.length === 0) {
  //             throw new Error("This deck doesn't contain any cards.");
  //           }
  //
  //           const cards = shuffle(cardsWithProgress(currentDeck.cards));
  //           return {
  //             deckId: currentDeck.id,
  //             cards,
  //           };
  //         },
  //         onclick({ state }) {
  //           const currentCard = state.cards[0];
  //           if (currentCard.sides.length > 1) {
  //             currentCard.sides.shift();
  //           } else {
  //             state.cards.shift();
  //           }
  //         },
  //         render({ state }) {
  //           if (state.cards.length === 0) {
  //             return "You're finished reviewing this deck.";
  //           }
  //           return state.cards[0].sides[0];
  //         },
  //       },
  //       [EvenAppPage.ALL_DECKS]: {
  //         init: () => ({
  //           index: 0,
  //           currentDeck: state.localStorage.deck,
  //         }),
  //         async onclick({ state }) {
  //           if (state.currentDeck.decks.length === 0) {
  //             return;
  //           }
  //           const nextDeck = state.currentDeck.decks[state.index];
  //           await refreshDeckCards(nextDeck);
  //           state.currentDeck = nextDeck;
  //           state.index = 0;
  //         },
  //         onscroll({ state: localState, event }) {
  //           const direction = event.direction === "down" ? 1 : -1;
  //           if (localState.index === 0 && direction === -1) {
  //             // if you're at the top, navigate to parent deck
  //             localState.currentDeck =
  //               traverseDeck(
  //                 undefined,
  //                 (deck) =>
  //                   deck.decks.findIndex(
  //                     (childDeck) => childDeck.id === localState.currentDeck.id,
  //                   ) > -1,
  //               ) || state.localStorage.deck;
  //             localState.index = 0;
  //             return;
  //           }
  //
  //           localState.index = Math.min(
  //             Math.max(localState.index + direction, 0),
  //             localState.currentDeck.decks.length - 1,
  //           );
  //         },
  //         render({ state }) {
  //           const childDeckList = state.currentDeck.decks.map(
  //             (deck, i) => "[" + (state.index === i ? "● " : "○ ") + deck.name + "]",
  //           );
  //           return `${state.currentDeck.name} (${state.currentDeck.cards.length} cards found)\n${childDeckList.join(" ")}`;
  //         },
  //       },
  //     }),
  //     [currentDeck],
  //   ),
  // );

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
          <Button leftIcon="inbox-2-line" disabled>
            Review
          </Button>
          <Popover
            trigger={<IconButton icon="more-2-line" alt="More options" />}
            className="gap-0 p-1"
          >
            <PopoverItem leftIcon="flashlight-line" disabled={!canReview} onClick={() => {}}>
              Cram
            </PopoverItem>
            <Separator className="my-1" />
            <RefreshDeckPopoverItem currentDeckId={currentDeckId} />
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

function RefreshDeckPopoverItem(props: { currentDeckId: string }) {
  const refreshDeckInner = useLoading(
    useCallback(async () => {
      // if you explicitly pressed a button to refresh, we should force refresh everything
      await refreshAllDecks(true);
      await refreshDeckCards(props.currentDeckId, true);
    }, []),
  );

  return (
    <PopoverItem
      leftIcon="refresh-line"
      loading={refreshDeckInner.loading}
      onClick={refreshDeckInner.method}
    >
      Refresh Deck
    </PopoverItem>
  );
}

function DueTodayButton() {
  const refreshDueCards = useLoading(
    useCallback(async () => {
      const dueTodayCards = await new MochiClient(store.localStorage.apiKey).getDueCards();
      if (dueTodayCards) {
        store.localStorage.dueToday.lastFetched = Date.now();
        store.localStorage.dueToday.cards = dueTodayCards;
      }
    }, []),
  );

  return (
    <Button
      interactive="primary_fill"
      leftIcon="calendar-check-line"
      loading={refreshDueCards.loading}
      disabled
      onClick={() => {
        if (
          store.localStorage.dueToday.cards.length === 0 ||
          daysPassed(store.localStorage.dueToday.lastFetched)
        ) {
          refreshDueCards.method();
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
  const apiKey = store.localStorage.apiKey;
  if (!apiKey) {
    return redirect("/onboarding");
  }

  const currentDeckId = params.deckId || MochiClient.DECK_ROOT_ID;
  await refreshAllDecks();
  await refreshDeckCards(currentDeckId);
});
