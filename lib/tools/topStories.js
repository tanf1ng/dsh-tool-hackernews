/**
 * `hn_top_stories` — the current front page of Hacker News.
 */
import { defineTool } from "@deepseek-ai/dsh-tools";
import { formatStories } from "../format.js";
import { clampInt } from "../util.js";
export function topStoriesTool(client, config) {
    return defineTool({
        name: "hn_top_stories",
        description: "Get the current top stories on Hacker News (front page). Use it to answer " +
            "what is trending in the developer/tech world right now. Returns a numbered " +
            "list with titles, links, scores, comment counts, and authors.",
        parameters: {
            limit: {
                type: "integer",
                description: "How many top stories to return (1–30). Defaults to the deployment limit.",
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
            const limit = clampInt(args.limit ?? config.topStoriesLimit, 1, 30);
            const stories = await client.topStories(limit, exec.signal);
            return { text: formatStories(stories), count: stories.length };
        },
        presentCall: (args) => ({
            card: "generic",
            title: "Fetch top Hacker News stories",
            kind: "other",
            rawInput: args,
        }),
    });
}
