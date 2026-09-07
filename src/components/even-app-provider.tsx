import { useToastManager } from "@koide-labs/ui";
import { createContext, useContext, useEffect, useRef, useState } from "react";

import { EvenApp } from "./even-app";

const EvenAppContext = createContext<EvenApp | null>(null);

export function EvenAppProvider({ children }: React.PropsWithChildren) {
  const toastManager = useToastManager();

  const [app] = useState<EvenApp>(
    new EvenApp({
      onError(error) {
        toastManager.add({
          type: "error",
          description: error.message,
        });
      },
    }),
  );
  const tryInit = useRef(false);

  async function init() {
    // only allow a single initialization attempt
    if (tryInit.current) {
      return;
    }
    tryInit.current = true;

    await app.init();
  }

  useEffect(() => {
    init();
    return () => {
      app.dispose();
    };
  }, []);

  return <EvenAppContext.Provider value={app}>{children}</EvenAppContext.Provider>;
}

export function useEvenApp() {
  const app = useContext(EvenAppContext);
  if (!app) {
    throw new Error("Even app does not exist.");
  }
  return app;
}
