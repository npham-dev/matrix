import "./index.css";

import { ThemeProvider, Toaster, View } from "@koide-labs/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, RouterProvider } from "react-router";

import { Connected } from "./components/connected.tsx";
import { withEvenApp } from "./lib/even-app/index.ts";
import { Cards, loader as cardsLoader } from "./pages/cards.tsx";
import { Onboarding, loader as onboardingLoader } from "./pages/onboarding.tsx";
import { Settings } from "./pages/settings.tsx";

const router = createHashRouter([
  {
    path: "/",
    Component: Cards,
    loader: cardsLoader,
  },
  {
    path: "/decks/:deckId",
    Component: Cards,
    loader: cardsLoader,
  },
  {
    path: "/onboarding",
    Component: Onboarding,
    loader: onboardingLoader,
  },
  {
    path: "/settings",
    Component: Settings,
    loader: withEvenApp(() => {}),
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider value="light">
      <Toaster>
        <View className="relative mx-auto min-h-screen w-full max-w-md gap-4 p-4">
          <View className="flex-1 overflow-x-hidden">
            <View>
              <RouterProvider router={router} />
            </View>
          </View>
          <Connected />
        </View>
      </Toaster>
    </ThemeProvider>
  </StrictMode>,
);
