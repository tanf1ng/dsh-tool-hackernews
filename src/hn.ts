/**
 * Minimal Hacker News API client over the free Algolia HN search API
 * (https://hn.algolia.com/api). No API key required.
 */

export const HN_API_BASE = "https://hn.algolia.com/api/v1";

/** One story hit from the Algolia search endpoint. */
export interface HnStoryHit {
  objectID: string;
  title?: string;
  url?: string;
  author?: string;
  points?: number;
  num_comments?: number;
  created_at?: string;
  story_text?: string;
}

/** One comment node in the nested item payload. */
export interface HnComment {
  id: number;
  author?: string;
  created_at?: string;
  text?: string;
  children?: HnComment[];
}

/** Full item (story) payload from `/items/{id}`. */
export interface HnItem {
  id: number;
  title?: string;
  url?: string;
  author?: string;
  points?: number;
  created_at?: string;
  text?: string;
  children?: HnComment[];
}

/** Structured error for model-visible failures. */
export class HnApiError extends Error {
  constructor(
    message: string,
    readonly code: "HN_NETWORK" | "HN_TIMEOUT" | "HN_HTTP" | "HN_NOT_FOUND",
  ) {
    super(message);
    this.name = "HnApiError";
  }
}

export interface HnClientOptions {
  /** Inject a fetch implementation (tests). Defaults to global fetch. */
  fetchImpl?: typeof fetch;
  /** Per-request timeout in milliseconds. Default 15000. */
  timeoutMs?: number;
}

export interface HnClient {
  topStories(limit: number, signal?: AbortSignal): Promise<HnStoryHit[]>;
  searchStories(
    query: string,
    tags: string,
    sinceHours: number,
    limit: number,
    signal?: AbortSignal,
  ): Promise<HnStoryHit[]>;
  item(id: number, signal?: AbortSignal): Promise<HnItem>;
}

export function createHnClient(options: HnClientOptions = {}): HnClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 15000;

  async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onOuterAbort = () => controller.abort();
    signal?.addEventListener("abort", onOuterAbort, { once: true });
    let response: Response;
    try {
      response = await fetchImpl(`${HN_API_BASE}${path}`, {
        signal: controller.signal,
        headers: { accept: "application/json" },
      });
    } catch (error) {
      if (controller.signal.aborted) {
        throw new HnApiError(
          "Hacker News API request aborted (timeout or caller cancellation)",
          "HN_TIMEOUT",
        );
      }
      throw new HnApiError(
        `Hacker News API request failed: ${(error as Error).message}`,
        "HN_NETWORK",
      );
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onOuterAbort);
    }
    if (!response.ok) {
      throw new HnApiError(
        `Hacker News API returned HTTP ${response.status}`,
        "HN_HTTP",
      );
    }
    return (await response.json()) as T;
  }

  return {
    async topStories(limit, signal) {
      const data = await request<{ hits: HnStoryHit[] }>(
        `/search?tags=front_page&hitsPerPage=${limit}`,
        signal,
      );
      return data.hits;
    },

    async searchStories(query, tags, sinceHours, limit, signal) {
      const params = new URLSearchParams({
        query,
        tags,
        hitsPerPage: String(limit),
      });
      if (sinceHours > 0) {
        const cutoff = Math.floor(Date.now() / 1000) - sinceHours * 3600;
        params.set("numericFilters", `created_at_i>${cutoff}`);
      }
      const data = await request<{ hits: HnStoryHit[] }>(
        `/search?${params.toString()}`,
        signal,
      );
      return data.hits;
    },

    async item(id, signal) {
      const data = await request<HnItem>(`/items/${id}`, signal);
      if (typeof data?.id !== "number") {
        throw new HnApiError(
          `Hacker News item ${id} not found`,
          "HN_NOT_FOUND",
        );
      }
      return data;
    },
  };
}
