/**
 * dsh-tool-hackernews — Hacker News tool suite for DeepSeek Harness agents.
 *
 * Registers three read-only, concurrency-safe tools over the free Algolia HN
 * search API (no API key required):
 *   - `hn_top_stories`: the current HN front page
 *   - `hn_search`: keyword search, optionally time- and tag-bounded
 *   - `hn_item`: one story with a bounded comment tree
 *
 * @module dsh-tool-hackernews
 */
import type { Context } from "@deepseek-ai/cordis";
import z from "@deepseek-ai/schemastery";
/** Cordis plugin name used by loader diagnostics and profile manifests. */
export declare const name = "tool-hackernews";
/** Services required by this plugin. */
export declare const inject: string[];
/** Plugin config: per-tool enablement, output bounds, and the request budget. */
export interface Config {
    /** Register `hn_top_stories`. Defaults to true. */
    registerTopStories?: boolean;
    /** Register `hn_search`. Defaults to true. */
    registerSearch?: boolean;
    /** Register `hn_item`. Defaults to true. */
    registerItem?: boolean;
    /** Default bound for `hn_top_stories` results. Defaults to 10. */
    topStoriesLimit?: number;
    /** Default bound for `hn_search` results. Defaults to 8. */
    searchLimit?: number;
    /** Default bound on comments rendered by `hn_item`. Defaults to 20. */
    maxComments?: number;
    /** Per-request timeout budget (ms). Defaults to 15000. */
    fetchTimeoutMs?: number;
}
export declare const Config: z<Config>;
/**
 * Register the enabled HN tools on `ctx.tools`. Each tool reads only external
 * data and never mutates agent state, so all three are concurrency-safe.
 * Disposers are fiber-scoped via the effect-based registries; no manual
 * teardown is needed.
 *
 * @param ctx - registrant context carrying the tool registry.
 * @param config - deployment policy for enablement and bounds.
 */
export declare function apply(ctx: Context, config: Config): void;
