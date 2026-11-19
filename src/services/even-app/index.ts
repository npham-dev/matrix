import {
  CreateStartUpPageContainer,
  MenuContainerProperty,
  MenuItemProperty,
  OsEventTypeList,
  RebuildPageContainer,
  TextContainerProperty,
  waitForEvenAppBridge,
  type EvenAppBridge,
} from "@evenrealities/even_hub_sdk";
import mitt from "mitt";

import type { Route } from "./route";

const noop = () => {};

export class EvenApp {
  static readonly DISPLAY_WIDTH = 576;
  static readonly DISPLAY_HEIGHT = 288;

  static readonly EVENT_LAYER = "eventLayer";
  static readonly EVENT_LAYER_ID = 1;

  routes: Record<string, Route>;

  private bridge!: EvenAppBridge;
  private unmountBridge = noop;

  readonly emitter = mitt<{
    scrollBottom: void;
    scrollTop: void;
    click: void;
    doubleClick: void;
    dispose: void;
  }>();

  private history: string[] = [];
  private historyIndex: number;
  private currentPath: string;
  private currentRoute: Route;

  async navigateTo(href = "/") {
    // if it's not a valid route, we'll just ignore it
    // TODO: error page for actual errors & 404
    if (!(href in this.routes) || href === this.currentPath) {
      return;
    }

    this.currentPath = href;
    await this.currentRoute.unmount();

    this.currentRoute = this.routes[href];
    await this.currentRoute.mount();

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
    this.bridge = await waitForEvenAppBridge();

    await this.bridge.createStartUpPageContainer(
      new CreateStartUpPageContainer({
        containerTotalNum: 1,
        textObject: [this.createEventLayer()],
        menuObject: this.createMenuObject(),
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

      const menuItem = event.menuItemClickEvent?.itemID;
      if (menuItem) {
      }

      if (event.menuItemClickEvent && typeof event.menuItemClickEvent.itemID === "number") {
        const itemId = event.menuItemClickEvent.itemID;
        // if (itemId <= this.router.length) {
        //   this.navigateTo(itemId);
        //   return;
        // }
        //
        // const actionId = itemId - this.router.length - 1;
        // this.actions[actionId].onClick();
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
  }

  createEventLayer() {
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
      content: " ",
      isEventCapture: 1,
    });
  }

  private createMenuObject() {
    // const pageMenuItems = this.router.map(
    //   ({ route }, i) =>
    //     new MenuItemProperty({
    //       itemName: route,
    //       itemID: i + 1,
    //     }),
    // );

    return new MenuContainerProperty({
      menuItems: [
        //...pageMenuItems,
        // ...this.actions.map(
        //   ({ name }, i) =>
        //     new MenuItemProperty({
        //       itemName: name,
        //       itemID: pageMenuItems.length + i + 1,
        //     }),
        // ),
      ],
    });
  }

  rebuildPageContainer(pageContainer: RebuildPageContainer) {
    this.bridge.rebuildPageContainer(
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

  async dispose() {
    this.bridge.shutDownPageContainer(1);
    this.unmountBridge();
    this.emitter.all.clear();
    await this.currentRoute.unmount();
  }
}

function eventTypeOf(envelope?: { eventType?: OsEventTypeList }): OsEventTypeList | null {
  if (!envelope) return null;
  return envelope.eventType ?? OsEventTypeList.CLICK_EVENT;
}

/*
 
const app = await createEvenApp({
  routes: {
    "/": homeRoute // created w/ createRoute 
  },
})

app.dispose()
 */
