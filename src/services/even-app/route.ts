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

export function createRoute(createRouteInner: (app: EvenApp) => Partial<Route>) {
  return function (app: EvenApp) {
    const route = createRouteInner(app);
    return {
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

/*
export const dashboard = createRoute((app: EvenApp) => ({ 
  // use proxies on menu to force refresh whenever we change it 
  menu: [
    { text: "", href: "" },  
  ], 
  mount() {
    app.emitter....
  }, 
  unmount() {

  },
}))


 * */
