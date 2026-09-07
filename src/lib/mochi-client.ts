// thin wrapper around Mochi REST API
export class MochiClient {
  static BASE_URL = "https://app.mochi.cards/api";
  static MAX_ITERATIONS = 10;
  static DOC_LIMIT = 100;
  static DECK_ROOT_ID = "root";

  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  static createRootDeck(): MochiDeck {
    return {
      name: MochiClient.DECK_ROOT_ID,
      id: MochiClient.DECK_ROOT_ID,
      "parent-id": null,
      children: [],
    };
  }

  async getAllDecks() {
    type ResponseDoc = {
      name: string;
      id: string;
      "parent-id": string;
      sort: number;
    };
    type Response = {
      bookmark: string;
      docs: ResponseDoc[];
    };

    const docs: ResponseDoc[] = [];

    let bookmark = "";
    for (let i = 0; i < MochiClient.MAX_ITERATIONS; i++) {
      const resp = await this.fetch<Response>(
        "GET",
        bookmark ? MochiClient.createPath("/decks", { bookmark }) : "/decks",
      );

      const prevBookmark = bookmark;
      bookmark = resp.bookmark;
      docs.push(...resp.docs);

      // exit early if bookmark hasn't changed or resulting decks is less than the limit
      if (resp.bookmark == prevBookmark || resp.docs.length < MochiClient.DOC_LIMIT) {
        break;
      }
    }

    const result: Record<string, MochiDeck> = {};

    // ensure that every deck exists in the result
    result[MochiClient.DECK_ROOT_ID] = MochiClient.createRootDeck();
    for (const doc of docs) {
      result[doc.id] = {
        ...doc,
        children: [],
      };
    }

    // build tree-like structure
    for (const doc of docs) {
      const parentId = doc["parent-id"] || MochiClient.DECK_ROOT_ID;
      if (parentId in result) {
        result[parentId].children.push(result[doc.id]);
      }
    }

    return result[MochiClient.DECK_ROOT_ID];
  }

  private getAuthorization() {
    return `Basic ${btoa(this.apiKey + ":")}`;
  }

  async fetch<T>(method: "GET" | "POST", path: string, body: unknown = undefined) {
    const resp = await fetch(`${MochiClient.BASE_URL}${MochiClient.normalizePath(path)}`, {
      method,
      headers: {
        Authorization: this.getAuthorization(),
        Accepts: "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    return resp.json() as T;
  }

  static createPath(path: string, paramsObj: Record<string, unknown> = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(paramsObj)) {
      params.set(key, String(value));
    }
    return `${MochiClient.normalizePath(path)}?${params.toString()}`;
  }

  static normalizePath(path: string) {
    if (path.startsWith("/")) {
      return path;
    }
    return `/${path}`;
  }
}

export type MochiCard = {};

export type MochiDeck = {
  name: string;
  id: string;
  "parent-id": string | null;
  children: MochiDeck[];
};
