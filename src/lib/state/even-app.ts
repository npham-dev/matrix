import {
  CreateStartUpPageContainer,
  MenuContainerProperty,
  OsEventTypeList,
  TextContainerProperty,
  TextContainerUpgrade,
  waitForEvenAppBridge,
  type EvenAppBridge,
} from "@evenrealities/even_hub_sdk";
import mitt from "mitt";
import { subscribe } from "valtio";

import { debounce } from "../debounced";
import { state, type State } from "./index";

export class EvenApp {
  private bridge: EvenAppBridge | null = null;
  private unsubscribe: Function[] = [];

  // broadcast nicer events for react app to consume
  // even bridge is ass
  private emitter = mitt<{
    click: {};
    swipe: {
      direction: "up" | "down";
    };
    menu: {
      itemId: number;
    };
  }>();

  static LOCAL_STORAGE_KEY = "store";

  getEmitter() {
    return this.emitter;
  }

  /**
   * Ensure that the Even bridge exists
   * Use before each loader
   */
  @exitIfLoading
  async init() {
    if (this.bridge) {
      return new Error("Even app is already initialized.");
    }

    const bridge = await waitForEvenAppBridge();
    this.bridge = bridge;

    // https://hub.evenrealities.com/docs/get-started/quickstart/first-app
    const result = await bridge.createStartUpPageContainer(
      new CreateStartUpPageContainer({
        containerTotalNum: 1,
        textObject: [
          new TextContainerProperty({
            xPosition: 0,
            yPosition: 0,
            width: 576,
            height: 288,
            borderWidth: 0,
            borderColor: 5,
            paddingLength: 4,
            containerID: 1,
            containerName: "main",
            content: "Welcome to Matrix.",
            isEventCapture: 1,
          }),
        ],
        menuObject: {
          menuItems: [
            { itemName: "Due today", itemID: 1 },
            { itemName: "Review", itemID: 2 },
            { itemName: "Cram", itemID: 3 },
            { itemName: "Stream", itemID: 4 },
          ],
        } as unknown as MenuContainerProperty,
      }),
    );

    if (!(result === 0 || result === 1)) {
      this.dispose();
      return new Error("Failed to create startup page container.");
    }

    this.handleEvents();
    await this.hydrateSettings();

    return null;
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

  private handleEvents() {
    if (!this.bridge) {
      return;
    }

    this.unsubscribe.push(
      this.bridge.onEvenHubEvent((event) => {
        console.log(event);

        const sysType = eventTypeOf(event.sysEvent);
        const textType = eventTypeOf(event.textEvent);

        const isType = (type: OsEventTypeList) => sysType === type || textType === type;

        if (
          // double click to exit
          isType(OsEventTypeList.DOUBLE_CLICK_EVENT) ||
          // force exit
          sysType === OsEventTypeList.SYSTEM_EXIT_EVENT ||
          sysType === OsEventTypeList.ABNORMAL_EXIT_EVENT ||
          // you must have a bridge to communicate
          !this.bridge
        ) {
          this.dispose();
        } else if (isType(OsEventTypeList.CLICK_EVENT)) {
          this.emitter.emit("click", {});
        } else if (isType(OsEventTypeList.SCROLL_BOTTOM_EVENT)) {
          this.emitter.emit("swipe", { direction: "down" });
        } else if (isType(OsEventTypeList.SCROLL_TOP_EVENT)) {
          this.emitter.emit("swipe", { direction: "up" });
        } else if (event.menuItemClickEvent && event.menuItemClickEvent.itemID) {
          this.emitter.emit("menu", { itemId: event.menuItemClickEvent.itemID });
        }
      }),
    );
  }

  private async hydrateSettings() {
    // exit if no bridge or we've alreadyloaded
    // if you want the latest settings, you should dispose & re-init
    if (!this.bridge || state.isLoaded) {
      return null;
    }

    let storage: State["localStorage"] | null = null;
    try {
      storage = JSON.parse((await this.bridge.getLocalStorage(EvenApp.LOCAL_STORAGE_KEY)) || "{}");
    } catch (_) {}

    state.isLoaded = true;
    if (storage) {
      Object.assign(state.localStorage, storage);
    }

    // sync changes through bridge
    this.unsubscribe.push(
      subscribe(
        state.localStorage,
        debounce(() => {
          this.bridge?.setLocalStorage(
            EvenApp.LOCAL_STORAGE_KEY,
            JSON.stringify(state.localStorage),
          );
        }, 250),
      ),
    );

    return storage;
  }

  dispose() {
    state.isLoaded = false;
    this.bridge?.shutDownPageContainer(1);
    for (const unsubscribe of this.unsubscribe) {
      unsubscribe();
    }

    this.bridge = null;
    this.unsubscribe = [];
  }
}

function exitIfLoading(method: any) {
  let loading = false;
  return async function replacementMethod(this: EvenApp, ...args: any[]) {
    if (loading) {
      return;
    }
    loading = true;
    const result = await method.call(this, ...args);
    loading = false;
    return result;
  };
}

function eventTypeOf(envelope?: { eventType?: OsEventTypeList }): OsEventTypeList | null {
  if (!envelope) return null;
  return envelope.eventType ?? OsEventTypeList.CLICK_EVENT;
}
