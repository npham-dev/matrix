import {
  CreateStartUpPageContainer,
  OsEventTypeList,
  TextContainerProperty,
  TextContainerUpgrade,
  waitForEvenAppBridge,
  type EvenAppBridge,
} from "@evenrealities/even_hub_sdk";
import { subscribe } from "valtio";

import { debounce } from "./debounced";
import { state, type State } from "./state";

export class EvenApp {
  private bridge: EvenAppBridge | null = null;
  private unsubscribe: Function[] = [];

  static SETTINGS_KEY = "settings";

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
            content: "Hello from G2!\n\nTap to count: 0\nDouble-tap to exit",
            isEventCapture: 1,
          }),
        ],
      }),
    );

    if (result !== 0) {
      this.bridge = null;
      return new Error("Even app failed to initialize container.");
    }

    this.handleEvents();
    this.hydrateSettings();

    return null;
  }

  private handleEvents() {
    if (!this.bridge) {
      return;
    }

    this.unsubscribe.push(
      this.bridge.onEvenHubEvent((event) => {
        const sysType = eventTypeOf(event.sysEvent);
        const textType = eventTypeOf(event.textEvent);

        if (
          // double click to exit
          sysType === OsEventTypeList.DOUBLE_CLICK_EVENT ||
          textType === OsEventTypeList.DOUBLE_CLICK_EVENT ||
          // force exit
          sysType === OsEventTypeList.SYSTEM_EXIT_EVENT ||
          sysType === OsEventTypeList.ABNORMAL_EXIT_EVENT ||
          // we only listen for container id of 1 (for now)
          event.textEvent?.containerID !== 1 ||
          // you must have a bridge to communicate
          !this.bridge
        ) {
          this.dispose();
        } else if (
          sysType === OsEventTypeList.CLICK_EVENT ||
          textType === OsEventTypeList.CLICK_EVENT
        ) {
          this.bridge.textContainerUpgrade(
            new TextContainerUpgrade({
              containerID: 1,
              containerName: "main",
              content: `Hello from G2!\n\nTap to count: 1\nDouble-tap to exit`,
            }),
          );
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

    let settings: State["settings"] | null = null;
    try {
      settings = JSON.parse((await this.bridge?.getLocalStorage(EvenApp.SETTINGS_KEY)) || "{}");
    } catch (_) {}

    state.isLoaded = true;
    if (settings) {
      Object.assign(state.settings, settings);
    }

    this.unsubscribe.push(
      subscribe(
        state,
        debounce(() => {
          this.bridge?.setLocalStorage(EvenApp.SETTINGS_KEY, JSON.stringify(settings));
        }, 100),
      ),
    );

    return settings;
  }

  dispose() {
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
