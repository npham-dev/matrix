import "./index.css";

import { ThemeProvider, Toaster, View } from "@koide-labs/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, RouterProvider } from "react-router";

import { Connected } from "./components/connected.tsx";
import { hydrateStateMiddleware } from "./lib/state.ts";
import { Cards, loader as cardsLoader } from "./pages/cards.tsx";
import { Onboarding } from "./pages/onboarding.tsx";
import { Settings } from "./pages/settings.tsx";

const router = createHashRouter([
  {
    path: "/",
    Component: Cards,
    loader: hydrateStateMiddleware(cardsLoader),
  },
  {
    path: "/onboarding",
    Component: Onboarding,
    loader: hydrateStateMiddleware(() => {}),
  },
  {
    path: "/settings",
    Component: Settings,
    loader: hydrateStateMiddleware(() => {}),
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider value="light">
      <Toaster>
        <View className="relative mx-auto min-h-screen w-full max-w-md p-2">
          <View className="flex-1 overflow-x-hidden overflow-y-auto">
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
