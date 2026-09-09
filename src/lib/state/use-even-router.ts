import { useEffectEvent, useEffect, useCallback } from "react";

import { state, type State } from ".";
import { type EvenAppEmitter, EvenAppPage, type EvenPageRouter } from "./even-app";

export function useEvenRouter(router: EvenPageRouter) {
  const onClick = useEffectEvent(async () => {
    try {
      await router[state.page.type]?.onclick?.({
        state: state.page,
      } as any);
    } catch (error) {
      console.error(error);
    }

    renderPage();
  });

  const onScroll = useEffectEvent(async (event: EvenAppEmitter["scroll"]) => {
    try {
      await router[state.page.type]?.onscroll?.({
        state: state.page,
        event,
      } as any);
    } catch (error) {
      console.error(error);
    }

    renderPage();
  });

  const onMenu = useEffectEvent(({ itemId }: EvenAppEmitter["menu"]) => {
    if (!(itemId in router)) {
      return;
    }

    const pageId = itemId as EvenAppPage;

    try {
      const pageData = router[pageId]?.init?.() || {};
      state.page = {
        type: pageId,
        ...pageData,
      } as State["page"];
      renderPage();
    } catch (error) {
      state.evenApp.renderText(
        error instanceof Error ? error.message : "Unexpected error. Check logs.",
      );
    }
  });

  const navigate = useCallback((itemId: EvenAppPage) => {
    onMenu({ itemId });
  }, []);

  const renderPage = useCallback(() => {
    try {
      const result = router[state.page.type]?.render({ state: state.page } as any);
      if (result) {
        state.evenApp.renderText(result);
      }
    } catch (error) {
      console.error(error);
    }
  }, [router]);

  useEffect(() => {
    const emitter = state.evenApp.emitter;

    emitter.on("click", onClick);
    emitter.on("scroll", onScroll);
    emitter.on("menu", onMenu);

    return () => {
      state.page = { type: EvenAppPage.HOME };
      emitter.all.clear();
    };
  }, []);

  return {
    renderPage,
    navigate,
  };
}
