/**
 * `hn_search` — keyword search over Hacker News stories.
 */
import { defineTool } from "@deepseek-ai/dsh-tools";
import { formatStories } from "../format.js";
import { clampInt } from "../util.js";
/** Valid Algolia HN tags a search may be restricted to. */
export const SEARCH_TAGS = ["story", "comment", "poll", "ask_hn", "show_hn"];
export function searchTool(client, config) {
    return defineTool({
        name: "hn_search",
        description: "Search Hacker News stories by keyword. Returns matching stories with links, " +
            "scores, comment counts, and authors. Optionally restrict to the last N hours " +
            "or to a specific tag (e.g. Ask HN / Show HN).",
        parameters: {
            query: {
                type: "string",
                required: true,
                description: "The search query, e.g. \"rust async\" or \"LLM agents\".",
            },
            tag: {
                type: "string",
                enum: [...SEARCH_TAGS],
                description: "Restrict results to one tag. Defaults to \"story\".",
            },
            since_hours: {
                type: "integer",
                description: "Only results from the last N hours (1–8760). Omit for all time.",
            },
            limit: {
                type: "integer",
                description: "How many results to return (1–30). Defaults to the deployment limit.",
            },
        },
        output: {
            schema: {
                type: "object",
                additionalProperties: false,
                properties: {
                    text: { type: "string", required: true },
                    count: { type: "integer", required: true },
                },
            },
            render: (_args, value) => [{ type: "text", text: value.text }],
        },
        timeoutMs: config.fetchTimeoutMs,
        isConcurrencySafe: () => true,
        async execute(args, exec) {
            const query = args.query.trim();
            if (query.length === 0)
                throw new Error("query must be a non-empty string");
            const tag = args.tag ?? "story";
            const limit = clampInt(args.limit ?? config.searchLimit, 1, 30);
            const sinceHours = args.since_hours === undefined ? 0 : clampInt(args.since_hours, 1, 8760);
            const stories = await client.searchStories(query, tag, sinceHours, limit, exec.signal);
            return { text: formatStories(stories), count: stories.length };
        },
        presentCall: (args) => ({
            card: "generic",
            title: `Search Hacker News: ${args.query}`,
            kind: "other",
            rawInput: args,
        }),
    });
}
