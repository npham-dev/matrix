import "./index.css";

import { ThemeProvider, Toaster, View } from "@koide-labs/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, RouterProvider } from "react-router";

import { Connected } from "./components/connected.tsx";
import { EvenAppProvider } from "./components/even-app-provider.tsx";
import { Cards, loader as cardsLoader } from "./pages/cards.tsx";
import { Onboarding } from "./pages/onboarding.tsx";

const router = createHashRouter([
  {
    path: "/",
    Component: Cards,
    loader: cardsLoader,
  },
  {
    path: "/onboarding",
    Component: Onboarding,
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider value="light">
      <Toaster>
        <EvenAppProvider>
          <View className="relative mx-auto min-h-screen w-full max-w-md p-2">
            <View className="flex-1 overflow-x-hidden overflow-y-auto">
              <RouterProvider router={router} />
            </View>
            <Connected />
          </View>
        </EvenAppProvider>
      </Toaster>
    </ThemeProvider>
  </StrictMode>,
);
