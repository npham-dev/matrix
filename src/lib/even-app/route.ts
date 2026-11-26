import type { EvenApp } from "./create";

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
  mount: (args: { params: Record<string, string>; url: URL }) => void | Promise<void>;
  unmount: () => void | Promise<void>;
};

export type CreateRouteInner = ReturnType<typeof createRoute>;

export function createRoute(createRouteInner: (app: EvenApp) => Partial<Route>) {
  return function (app: EvenApp) {
    const route = createRouteInner(app);
    return {
      // TODO: maybe proxy the menu to force refresh whenever we change it
      menu: route.menu,
      async mount(args) {
        if (typeof route.mount === "function") {
          await route.mount(args);
        }
      },
      async unmount() {
        if (typeof route.unmount === "function") {
          await route.unmount();
        }
      },
    } as Route;
  };
}
