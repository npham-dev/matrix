import {
  CreateStartUpPageContainer,
  OsEventTypeList,
  TextContainerProperty,
  TextContainerUpgrade,
  waitForEvenAppBridge,
  type EvenAppBridge,
} from "@evenrealities/even_hub_sdk";
import { subscribe } from "valtio";

import { state, type State } from "./state";

const STATE_KEY = "state" as const;

const noop = () => {};

type EvenAppArgs = {
  onError?: (error: Error) => void;
};

export class EvenApp {
  private bridge: EvenAppBridge | null = null;
  private initialized = false;
  private unsubscribe: Function[] = [];

  readonly onError: NonNullable<EvenAppArgs["onError"]>;

  constructor({ onError = noop }: EvenAppArgs = {}) {
    this.onError = onError;
  }

  /**
   * Setup even app
   */
  @exitIfLoading
  @broadcastOnError
  async init() {
    if (this.initialized) {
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

    this.initialized = result === 0;
    if (!this.initialized) {
      return new Error("Even app failed to initialize container.");
    }

    this.unsubscribe.push(
      bridge.onEvenHubEvent((event) => {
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
          event.textEvent?.containerID !== 1
        ) {
          this.dispose();
        } else if (
          sysType === OsEventTypeList.CLICK_EVENT ||
          textType === OsEventTypeList.CLICK_EVENT
        ) {
          bridge.textContainerUpgrade(
            new TextContainerUpgrade({
              containerID: 1,
              containerName: "main",
              content: `Hello from G2!\n\nTap to count: 1\nDouble-tap to exit`,
            }),
          );
        }
      }),
    );

    // hydrate state
    let storedState: State | null = null;
    try {
      storedState = JSON.parse(await bridge.getLocalStorage(STATE_KEY));
    } catch (_) {}

    state.isLoaded = true;
    if (storedState) {
      Object.assign(state, storedState);
    }

    // sync state changes to local storage
    let timeout: number;
    this.unsubscribe.push(
      subscribe(state, () => {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
          bridge.setLocalStorage(STATE_KEY, JSON.stringify(state));
        }, 100);
      }),
    );

    return null;
  }

  dispose() {
    this.bridge?.shutDownPageContainer(1);
    for (const unsubscribe of this.unsubscribe) {
      unsubscribe();
    }

    this.bridge = null;
    this.initialized = false;
    this.unsubscribe = [];
  }
}

function broadcastOnError(method: any) {
  return async function replacementMethod(this: EvenApp, ...args: any[]) {
    const result = await method.call(this, ...args);
    if (result instanceof Error) {
      this.onError(result);
    }
    return result;
  };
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
