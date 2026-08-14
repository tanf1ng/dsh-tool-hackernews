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
import { createHnClient } from "./hn.js";
import { itemTool } from "./tools/item.js";
import { searchTool } from "./tools/search.js";
import { topStoriesTool } from "./tools/topStories.js";

/** Cordis plugin name used by loader diagnostics and profile manifests. */
export const name = "tool-hackernews";

/** Services required by this plugin. */
export const inject = ["tools"];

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

export const Config: z<Config> = z.object({
  registerTopStories: z.boolean().default(true),
  registerSearch: z.boolean().default(true),
  registerItem: z.boolean().default(true),
  topStoriesLimit: z.number().min(1).max(30).default(10),
  searchLimit: z.number().min(1).max(30).default(8),
  maxComments: z.number().min(0).max(100).default(20),
  fetchTimeoutMs: z.number().min(1000).max(120000).default(15000),
});

/**
 * Register the enabled HN tools on `ctx.tools`. Each tool reads only external
 * data and never mutates agent state, so all three are concurrency-safe.
 * Disposers are fiber-scoped via the effect-based registries; no manual
 * teardown is needed.
 *
 * @param ctx - registrant context carrying the tool registry.
 * @param config - deployment policy for enablement and bounds.
 */
export function apply(ctx: Context, config: Config): void {
  // The DSH loader resolves the plugin Config through the schema before
  // calling apply, so defaults are already filled; this narrows the type.
  const resolved = config as Required<Config>;
  const client = createHnClient({ timeoutMs: resolved.fetchTimeoutMs });
  if (resolved.registerTopStories) {
    ctx.tools.register(topStoriesTool(client, resolved));
  }
  if (resolved.registerSearch) {
    ctx.tools.register(searchTool(client, resolved));
  }
  if (resolved.registerItem) {
    ctx.tools.register(itemTool(client, resolved));
  }
}
