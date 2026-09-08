// thin wrapper around Mochi REST API
export class MochiClient {
  static BASE_URL = "https://app.mochi.cards/api";

  // imo 1000 decks/cards at any given time is sufficient as a hard limit
  // hard limit so we don't get ratelimited basically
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
      sort: 0,
      cards: [],
      decks: [],
    };
  }

  // TODO exponential backoff decorator if result is null

  async getDueCards() {
    return this.fetch<MochiCard[]>("GET", "/due");
  }

  async getCards(deckId: string) {
    const cards = (
      await this.getAll<MochiCard>((bookmark) =>
        this.fetch(
          "GET",
          MochiClient.createPath("/cards", {
            bookmark,
            "deck-id": deckId,
            limit: MochiClient.DOC_LIMIT,
          }),
        ),
      )
    )?.filter((card) => card.content.trim().length > 0);

    return cards || null;
  }

  async getDeck(deckId: string | null) {
    type Doc = Pick<MochiDeck, "name" | "id" | "parent-id" | "sort">;
    const docs = await this.getAll<Doc>((bookmark) =>
      this.fetch("GET", MochiClient.createPath(`/decks/${deckId}`, { bookmark })),
    );
    return docs;
  }

  async getAllDecks() {
    type Doc = Pick<MochiDeck, "name" | "id" | "parent-id" | "sort">;

    const docs = await this.getAll<Doc>((bookmark) =>
      this.fetch("GET", MochiClient.createPath("/decks", { bookmark })),
    );
    if (!docs) {
      return null;
    }

    const result: Record<string, MochiDeck> = {};

    // ensure that every deck exists in the result
    result[MochiClient.DECK_ROOT_ID] = MochiClient.createRootDeck();
    for (const doc of docs) {
      result[doc.id] = {
        ...doc,
        cards: [],
        decks: [],
      };
    }

    // build tree-like structure
    for (const doc of docs) {
      const parentId = doc["parent-id"] || MochiClient.DECK_ROOT_ID;
      if (parentId in result) {
        result[parentId].decks.push(result[doc.id]);
      }
    }

    // sort all children
    for (const key in result) {
      result[key].decks = result[key].decks.sort((deckA, deckB) => deckA.sort - deckB.sort);
    }

    return result[MochiClient.DECK_ROOT_ID];
  }

  private async getAll<Doc>(
    fetch: (bookmark: string) => Promise<{
      bookmark: string;
      docs: Doc[];
    } | null>,
  ) {
    const docs: Doc[] = [];
    let bookmark = "";
    for (let i = 0; i < MochiClient.MAX_ITERATIONS; i++) {
      const resp = await fetch(bookmark);
      if (!resp || !("docs" in resp && Array.isArray(resp.docs))) {
        return null;
      }

      const prevBookmark = bookmark;
      bookmark = resp.bookmark;
      docs.push(...resp.docs);

      // exit early if bookmark hasn't changed or resulting decks is less than the limit
      if (resp.bookmark == prevBookmark || resp.docs.length < MochiClient.DOC_LIMIT) {
        break;
      }
    }
    return docs;
  }

  private getAuthorization() {
    return `Basic ${btoa(this.apiKey + ":")}`;
  }

  async fetch<T>(method: "GET" | "POST", path: string, body: unknown = undefined) {
    if (!this.apiKey) {
      return null;
    }

    console.log(this.getAuthorization(), path);

    return fetch(`${MochiClient.BASE_URL}${MochiClient.normalizePath(path)}`, {
      method,
      headers: {
        Authorization: this.getAuthorization(),
        Accepts: "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    })
      .then((res) => res.json() as T)
      .catch(() => null);
  }

  static createPath(path: string, paramsObj: Record<string, unknown> = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(paramsObj)) {
      if (value) {
        params.set(key, String(value));
      }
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

export type MochiCard = {
  content: string;
  name: string;
  "deck-id": string;
  id: string;
};

export type MochiDeck = {
  name: string;
  id: string;
  "parent-id": string | null;
  sort: number;

  // add-ons for tree-like structure
  cards: MochiCard[];
  decks: MochiDeck[];
};
