/**
 * Minimal Hacker News API client over the free Algolia HN search API
 * (https://hn.algolia.com/api). No API key required.
 */
export declare const HN_API_BASE = "https://hn.algolia.com/api/v1";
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
export declare class HnApiError extends Error {
    readonly code: "HN_NETWORK" | "HN_TIMEOUT" | "HN_HTTP" | "HN_NOT_FOUND";
    constructor(message: string, code: "HN_NETWORK" | "HN_TIMEOUT" | "HN_HTTP" | "HN_NOT_FOUND");
}
export interface HnClientOptions {
    /** Inject a fetch implementation (tests). Defaults to global fetch. */
    fetchImpl?: typeof fetch;
    /** Per-request timeout in milliseconds. Default 15000. */
    timeoutMs?: number;
}
export interface HnClient {
    topStories(limit: number, signal?: AbortSignal): Promise<HnStoryHit[]>;
    searchStories(query: string, tags: string, sinceHours: number, limit: number, signal?: AbortSignal): Promise<HnStoryHit[]>;
    item(id: number, signal?: AbortSignal): Promise<HnItem>;
}
export declare function createHnClient(options?: HnClientOptions): HnClient;
