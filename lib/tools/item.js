/**
 * `hn_item` — one Hacker News story with a bounded comment tree.
 */
import { defineTool } from "@deepseek-ai/dsh-tools";
import { formatItem } from "../format.js";
import { clampInt } from "../util.js";
export function itemTool(client, config) {
    return defineTool({
        name: "hn_item",
        description: "Get one Hacker News story (by numeric item id) with its top comments. " +
            "Comment output is bounded to protect context; increase max_comments to see more.",
        parameters: {
            id: {
                type: "integer",
                required: true,
                description: "The numeric Hacker News item id (visible in the thread URL).",
            },
            max_comments: {
                type: "integer",
                description: "Max comments to include (0–100). Defaults to the deployment limit.",
            },
        },
        output: {
            schema: {
                type: "object",
                additionalProperties: false,
                properties: {
                    text: { type: "string", required: true },
                    shown: { type: "integer", required: true },
                    total: { type: "integer", required: true },
                },
            },
            render: (_args, value) => [{ type: "text", text: value.text }],
        },
        timeoutMs: config.fetchTimeoutMs,
        isConcurrencySafe: () => true,
        async execute(args, exec) {
            if (args.id <= 0)
                throw new Error("id must be a positive integer");
            const item = await client.item(args.id, exec.signal);
            const max = clampInt(args.max_comments ?? config.maxComments, 0, 100);
            const { text, shown, total } = formatItem(item, max);
            return { text, shown, total };
        },
        presentCall: (args) => ({
            card: "generic",
            title: `Read Hacker News item ${args.id}`,
            kind: "other",
            rawInput: args,
        }),
    });
}
