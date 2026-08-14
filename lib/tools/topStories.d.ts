import type { HnClient } from "../hn.js";
export interface TopStoriesConfig {
    topStoriesLimit: number;
    fetchTimeoutMs: number;
}
export declare function topStoriesTool(client: HnClient, config: TopStoriesConfig): import("@deepseek-ai/dsh-tools").ToolDefinition;
