import {
  CreateStartUpPageContainer,
  MenuContainerProperty,
  MenuItemProperty,
  OsEventTypeList,
  RebuildPageContainer,
  TextContainerProperty,
  TextContainerUpgrade,
  waitForEvenAppBridge,
  type EvenAppBridge,
} from "@evenrealities/even_hub_sdk";
import mitt from "mitt";

import { clamp } from "../utils";
import type { Route, CreateRouteInner } from "./route";

const noop = () => {};

export type EvenAppArgs = {
  routes: Record<string, CreateRouteInner>;
};

export async function createEvenApp(args: EvenAppArgs) {
  const evenApp = new EvenApp(args);
  await evenApp.init();
  return evenApp;
}

export class EvenApp {
  static readonly DISPLAY_WIDTH = 576;
  static readonly DISPLAY_HEIGHT = 288;

  static readonly EVENT_LAYER = "eventLayer";
  static readonly EVENT_LAYER_ID = 1;

  static readonly PROTOCOL = "app://";

  private routes: Record<string, Route> = {};

  private bridge: EvenAppBridge | null = null;
  private unmountBridge = noop;

  readonly emitter = mitt<{
    scrollBottom: void;
    scrollTop: void;
    click: void;
    doubleClick: void;
    dispose: void;
  }>();

  // TODO: navigating loader
  // it should be possible to interrupt navigation as well if we navigate again - abort controller?

  private history: string[] = [];
  private historyIndex: number = 0;
  private location: string = "";
  private currentRoute: Route = { menu: [], mount: noop, unmount: noop };
  private currentRoutePageContainer: RebuildPageContainer | null = null;

  private args: EvenAppArgs;

  constructor(args: EvenAppArgs) {
    this.args = args;
  }

  getBridge() {
    return this.bridge;
  }

  private getComponents(path: string) {
    return path
      .split("/")
      .map((c) => c.trim())
      .filter((c) => c.length > 0);
  }

  private getPath(url: URL | string) {
    const normalizedURL = typeof url === "string" ? new URL(url, EvenApp.PROTOCOL) : url;
    return normalizedURL.href.substring(EvenApp.PROTOCOL.length);
  }

  private findRoute(href: string) {
    const url = new URL(href, EvenApp.PROTOCOL);

    // let's try to find a matching route
    // yeah you probably could regex this but i don't know ts off the top of my head
    // TODO: is regex better cause then we can reuse matching + extracting?
    const path = this.getPath(url);

    // do we have a direct match in the path?
    // the path cannot have matchers like :id
    if (!path.includes(":") && path in this.routes) {
      return {
        url,
        route: this.routes[path],
        routeParams: {},
      };
    }

    const urlComponents = this.getComponents(path);
    let foundRoute: string | null = null;
    let routeParams = {};
    routes: for (const routeKey in this.routes) {
      const routeComponents = this.getComponents(routeKey);
      // TODO: support wildcard routes
      // right now since we only do explicit routes like :id, the component lengths have to match
      if (urlComponents.length !== routeComponents.length) {
        continue;
      }

      const params: Record<string, string> = {};
      for (let i = 0; i < urlComponents.length; i++) {
        if (routeComponents[i].startsWith(":")) {
          const param = routeComponents[i].substring(1);
          params[param] = urlComponents[i];
        } else if (urlComponents[i] !== routeComponents[i]) {
          continue routes;
        }
      }

      foundRoute = routeKey;
      routeParams = params;
    }

    if (!foundRoute) {
      return null;
    }

    return {
      url,
      route: this.routes[foundRoute],
      routeParams,
    };
  }

  async navigateTo(href = "/") {
    const result = this.findRoute(href);
    if (!result) {
      // TODO: error page for actual errors & 404
      // right now we just ignore it
      return this.currentRoute;
    } else if (result.url.pathname === this.location) {
      // if it's the same route, ignore it
      return this.currentRoute;
    }

    await this.currentRoute.unmount();

    this.location = result.url.pathname;
    this.currentRoute = result.route;
    await this.currentRoute.mount({
      params: result.routeParams,
      url: result.url,
    });

    // add to history
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(href);
    this.historyIndex = this.history.length - 1;

    return this.currentRoute;
  }

  back(steps: number) {
    this.historyIndex = Math.max(this.historyIndex - steps, 0);
    return this.navigateTo(this.history[this.historyIndex]);
  }

  forward(steps: number) {
    this.historyIndex = Math.min(this.historyIndex + steps, this.history.length - 1);
    return this.navigateTo(this.history[this.historyIndex]);
  }

  async init() {
    if (this.bridge) {
      return;
    }

    this.bridge = await waitForEvenAppBridge();
    await this.bridge.createStartUpPageContainer(
      new CreateStartUpPageContainer({
        containerTotalNum: 1,
        textObject: [this.createEventLayer()],
        menuObject: new MenuContainerProperty(),
      }),
    );

    this.unmountBridge = this.bridge.onEvenHubEvent((event) => {
      const sysType = eventTypeOf(event.sysEvent);
      const textType = eventTypeOf(event.textEvent);
      const isType = (type: OsEventTypeList) => sysType === type || textType === type;

      if (isType(OsEventTypeList.SCROLL_BOTTOM_EVENT)) {
        this.emitter.emit("scrollBottom");
        return;
      }
      if (isType(OsEventTypeList.SCROLL_TOP_EVENT)) {
        this.emitter.emit("scrollTop");
        return;
      }
      if (isType(OsEventTypeList.CLICK_EVENT)) {
        this.emitter.emit("click");
        return;
      }
      if (isType(OsEventTypeList.DOUBLE_CLICK_EVENT)) {
        this.emitter.emit("doubleClick");
        return;
      }

      // const menuItem = event.menuItemClickEvent?.itemID;
      // if (menuItem) {
      // }

      if (event.menuItemClickEvent && typeof event.menuItemClickEvent.itemID === "number") {
        const menu = this.currentRoute.menu;
        const menuItem = menu[clamp(event.menuItemClickEvent.itemID - 1, 0, menu.length - 1)];

        if ("href" in menuItem) {
          this.navigateTo(menuItem.href);
        } else if ("onClick" in menuItem) {
          menuItem.onClick();
        }

        return;
      }

      if (
        sysType === OsEventTypeList.SYSTEM_EXIT_EVENT ||
        sysType === OsEventTypeList.ABNORMAL_EXIT_EVENT
      ) {
        this.emitter.emit("dispose");
        this.dispose();
      }
    });

    // initialize routes
    this.routes = {};
    for (const href in this.args.routes) {
      const path = this.getPath(href);
      this.routes[path] = this.args.routes[path](this);
    }
  }

  private createEventLayer() {
    return new TextContainerProperty({
      xPosition: 0,
      yPosition: 0,
      width: EvenApp.DISPLAY_WIDTH,
      height: EvenApp.DISPLAY_HEIGHT,
      borderWidth: 0,
      borderColor: 0,
      paddingLength: 0,
      containerID: EvenApp.EVENT_LAYER_ID,
      containerName: EvenApp.EVENT_LAYER,
      content: "",
      isEventCapture: 1,
    });
  }

  private createMenuObject() {
    return new MenuContainerProperty({
      menuItems: this.currentRoute.menu.map(
        (menuItem, i) =>
          new MenuItemProperty({
            itemName: menuItem.text,
            // Menu ID cannot be 0
            // https://hub.evenrealities.com/docs/build/contextual-menu
            itemID: i + 1,
          }),
      ),
    });
  }

  renderText(content: string) {
    this.bridge?.textContainerUpgrade(
      new TextContainerUpgrade({
        containerID: 1,
        containerName: "main",
        content,
      }),
    );
  }

  rebuildMenu() {
    // no content to rebuild
    // TODO: verify that rebuilding even requires the old layout
    if (!this.currentRoutePageContainer) {
      return;
    }

    this.rebuildPageContainer(this.currentRoutePageContainer);
  }

  rebuildPageContainer(pageContainer: RebuildPageContainer) {
    this.currentRoutePageContainer = pageContainer;
    this.bridge?.rebuildPageContainer(
      new RebuildPageContainer({
        ...pageContainer,
        containerTotalNum:
          (pageContainer.textObject?.length ?? 0) +
          (pageContainer.listObject?.length ?? 0) +
          (pageContainer.imageObject?.length ?? 0),
        textObject: [this.createEventLayer(), ...(pageContainer.textObject || [])],
        menuObject: this.createMenuObject(),
      }),
    );
  }

  appendTextContainer() {
    this.rebuildPageContainer(
      new RebuildPageContainer({
        textObject: [
          new TextContainerProperty({
            containerID: 1,
            containerName: "main",
          }),
        ],
      }),
    );
  }

  async dispose() {
    this.bridge?.shutDownPageContainer(1);
    this.bridge = null;
    this.unmountBridge();

    this.emitter.all.clear();

    await this.currentRoute.unmount();
  }
}

function eventTypeOf(envelope?: { eventType?: OsEventTypeList }): OsEventTypeList | null {
  if (!envelope) return null;
  return envelope.eventType ?? OsEventTypeList.CLICK_EVENT;
}
