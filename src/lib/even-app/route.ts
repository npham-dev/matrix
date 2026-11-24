import type { EvenApp } from ".";

export type Route = {
  menu: Array<
    | {
        text: string;
        href: string;
      }
    | {
        text: string;
        onClick: () => {};
      }
  >;
  mount: () => void | Promise<void>;
  unmount: () => void | Promise<void>;
};

export type CreateRouteInner = ReturnType<typeof createRoute>;

export function createRoute(createRouteInner: (app: EvenApp) => Partial<Route>) {
  return function (app: EvenApp) {
    const route = createRouteInner(app);
    return {
      // TODO: proxy the menu to force refresh whenever we change it
      menu: route.menu,
      async mount() {
        await invoke(route.mount);
      },
      async unmount() {
        await invoke(route.unmount);
      },
    } as Route;
  };
}

async function invoke(method: any) {
  if (typeof method === "function") {
    await method();
  }
}
