import type { HnClient } from "../hn.js";
/** Valid Algolia HN tags a search may be restricted to. */
export declare const SEARCH_TAGS: readonly ["story", "comment", "poll", "ask_hn", "show_hn"];
export interface SearchConfig {
    searchLimit: number;
    fetchTimeoutMs: number;
}
export declare function searchTool(client: HnClient, config: SearchConfig): import("@deepseek-ai/dsh-tools").ToolDefinition;
