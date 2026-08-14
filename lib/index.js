import z from "@deepseek-ai/schemastery";
import { createHnClient } from "./hn.js";
import { itemTool } from "./tools/item.js";
import { searchTool } from "./tools/search.js";
import { topStoriesTool } from "./tools/topStories.js";
/** Cordis plugin name used by loader diagnostics and profile manifests. */
export const name = "tool-hackernews";
/** Services required by this plugin. */
export const inject = ["tools"];
export const Config = z.object({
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
export function apply(ctx, config) {
    // The DSH loader resolves the plugin Config through the schema before
    // calling apply, so defaults are already filled; this narrows the type.
    const resolved = config;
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
